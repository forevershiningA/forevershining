import { getAppOrigin } from '#/lib/site-url';
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getServerSession } from '#/lib/auth/session';
import { getProjectRecord } from '#/lib/projects-db';
import { db } from '#/lib/db/index';
import { orders } from '#/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import * as Sentry from '@sentry/nextjs';

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    console.error('STRIPE_SECRET_KEY is not set');
    Sentry.captureMessage('Stripe checkout is not configured', {
      level: 'error',
      tags: { subsystem: 'checkout' },
    });
    return NextResponse.json(
      { error: 'Payment not configured' },
      { status: 500 },
    );
  }

  const stripe = new Stripe(stripeKey);

  try {
    const body = (await request.json()) as {
      projectId: string;
      orderId: string;
      customerEmail: string;
    };

    const { projectId, orderId, customerEmail } = body;
    const project = await getProjectRecord(projectId, session.accountId);
    const order = await db.query.orders.findFirst({
      where: and(
        eq(orders.id, orderId),
        eq(orders.projectId, projectId),
        eq(orders.accountId, session.accountId),
        eq(orders.status, 'pending'),
      ),
    });

    if (!project || !order) {
      return NextResponse.json(
        { error: 'Pending order not found' },
        { status: 404 },
      );
    }

    const amountCents = order.totalCents;
    const currency = order.currency;

    if (amountCents <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    const origin = getAppOrigin();

    // Only pass image URLs that are absolute (Stripe requires full URLs)
    const images =
      project.screenshotPath && project.screenshotPath.startsWith('http')
        ? [project.screenshotPath]
        : undefined;

    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer_email: customerEmail,
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: amountCents,
            product_data: {
              name: project.title,
              ...(images ? { images } : {}),
            },
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${origin}/my-account/designs/${projectId}/buy?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/my-account/designs/${projectId}/buy?payment=cancel`,
      metadata: { orderId, projectId, accountId: session.accountId },
    });

    return NextResponse.json({ sessionId: checkoutSession.id });
  } catch (err) {
    console.error('Stripe session error:', err);
    Sentry.captureMessage('Stripe checkout session creation failed', {
      level: 'error',
      tags: {
        subsystem: 'checkout',
        error_type: err instanceof Error ? err.name.slice(0, 100) : 'Unknown',
      },
    });
    return NextResponse.json(
      { error: 'Failed to create payment session' },
      { status: 500 },
    );
  }
}
