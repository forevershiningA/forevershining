import {
  Button,
  Column,
  Hr,
  Row,
  Section,
  Text,
} from '@react-email/components';
import * as React from 'react';
import type { CountryEmailConfig, SavedDesignEmailData } from '../types';
import { appendDesignName } from '../helpers';
import { DesignPreview } from './components/DesignPreview';
import { EmailLayout } from './components/EmailLayout';
import { QuoteTable } from './components/QuoteTable';

interface SavedDesignEmailProps {
  data: SavedDesignEmailData;
  config: CountryEmailConfig;
  translations: Record<string, string>;
}

export function SavedDesignEmail({
  data,
  config,
  translations,
}: SavedDesignEmailProps) {
  const t = (key: string) => translations[key] ?? key;

  const shared = Boolean(data.reviewUrl);
  const title = shared
    ? 'A memorial design has been shared with you'
    : appendDesignName(t('your_design_have_been_saved'), data.designName);
  const previewText = shared
    ? title
    : `Your memorial design "${data.designName}" has been saved. View your quote inside.`;

  const firstName = (() => {
    const n = data.recipientName ?? data.recipientEmail;
    if (n.includes('@')) return n.split('@')[0]; // extract local-part of email
    return n.split(' ')[0]; // take first word of full name
  })();

  const totalFormatted =
    config.currencySide === 0
      ? `${config.currencySymbol}${(data.totalCents / 100).toFixed(2)}`
      : `${(data.totalCents / 100).toFixed(2)} ${config.currencySymbol}`;

  const editUrl = `${config.link}/my-account`;
  const viewDesignUrl =
    data.reviewUrl ?? `${config.link}/design/${data.designId}`;
  const contactUrl = `mailto:${config.email}`;

  return (
    <EmailLayout config={config} title={title} previewText={previewText}>
      <Section style={hero}>
        <Text style={heroEyebrow}>
          {shared ? 'Family Review' : 'Memorial Design Saved'}
        </Text>
        <Text style={heroHeading}>
          {shared ? (
            title
          ) : (
            <>
              Your design is ready, <span style={heroName}>{firstName}</span>.
            </>
          )}
        </Text>
        <Text style={heroCopy}>
          {shared ? (
            <>
              Open <strong>{data.designName}</strong> to review the design and
              estimate.
            </>
          ) : (
            <>
              We&apos;ve saved <strong>&ldquo;{data.designName}&rdquo;</strong>{' '}
              to your account. Your estimate is below.
            </>
          )}
        </Text>
      </Section>

      <Hr style={divider} />

      <DesignPreview
        screenshotUrl={data.screenshotUrl}
        designName={data.designName}
        viewUrl={viewDesignUrl}
        editUrl={shared ? undefined : editUrl}
      />

      {data.accessCode && (
        <Section style={accessCodeBox}>
          <Text style={accessCodeLabel}>Family review access code</Text>
          <Text style={accessCodeValue}>{data.accessCode}</Text>
          <Text style={accessCodeNote}>
            Enter this code when opening the shared design link.
          </Text>
        </Section>
      )}

      {data.totalCents > 0 && data.quoteItems.length === 0 && (
        <Section style={priceCard}>
          <Text style={priceLabel}>Estimated Quote</Text>
          <Text style={priceAmount}>{totalFormatted}</Text>
          <Text style={priceNote}>
            Indicative pricing · Final quote confirmed on order
          </Text>
        </Section>
      )}

      {data.quoteItems.length > 0 && (
        <QuoteTable
          items={data.quoteItems}
          subtotalCents={data.subtotalCents}
          taxCents={data.taxCents}
          totalCents={data.totalCents}
          currency={data.currency}
          currencySymbol={config.currencySymbol}
          currencySide={config.currencySide}
          authority="estimate"
          totalLabel="Estimated total"
          quoteStyle="ruled"
        />
      )}

      <Hr style={divider} />

      <Section style={nextStepsSection}>
        <Text style={nextStepsHeading}>What would you like to do next?</Text>
        <Row>
          <Column style={stepCol}>
            <Text style={stepIcon}>View</Text>
            <Text style={stepTitle}>View Design</Text>
            <Text style={stepText}>
              See the full 3D design and quote in your browser
            </Text>
            <Button href={viewDesignUrl} style={stepBtnPrimary}>
              View Design
            </Button>
          </Column>
          <Column style={stepDivider} />
          {!shared && (
            <>
              <Column style={stepCol}>
                <Text style={stepIcon}>Edit</Text>
                <Text style={stepTitle}>Edit Design</Text>
                <Text style={stepText}>
                  Refine inscriptions, materials or dimensions
                </Text>
                <Button href={editUrl} style={stepBtn}>
                  Open Designer
                </Button>
              </Column>
              <Column style={stepDivider} />
            </>
          )}
          <Column style={stepCol}>
            <Text style={stepIcon}>Help</Text>
            <Text style={stepTitle}>Get in Touch</Text>
            <Text style={stepText}>Questions? Our team is ready to help</Text>
            <Button href={contactUrl} style={stepBtn}>
              Contact Us
            </Button>
          </Column>
        </Row>
      </Section>

      <Hr style={divider} />

      <Section style={warrantyBox}>
        <Row>
          <Column style={{ width: '36px', verticalAlign: 'top' }}>
            <Text style={warrantyIcon}>OK</Text>
          </Column>
          <Column>
            <Text style={warrantyTitle}>Before you order</Text>
            <Text style={warrantyText}>
              Check the names, dates, and dimensions. Ask for written warranty
              terms and delivery estimates for your memorial.
            </Text>
          </Column>
        </Row>
      </Section>

      <Text style={closing}>
        {translations.if_you_have_any_questions ||
          `If you have any questions or would like to discuss your design, please don't hesitate to reach out. We're here to help.`}
      </Text>

      <Text style={signature}>
        With care,
        <br />
        <strong style={signatureCompany}>{config.company}</strong>
        <br />
        <span style={signatureContact}>{config.email}</span>
      </Text>
    </EmailLayout>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const hero: React.CSSProperties = { textAlign: 'center', padding: '0 0 24px' };

const heroEyebrow: React.CSSProperties = {
  color: '#8c7657',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '2px',
  textTransform: 'uppercase',
  margin: '0 0 14px',
};

const heroHeading: React.CSSProperties = {
  color: '#302719',
  fontFamily: 'Georgia, "Times New Roman", serif',
  fontSize: '30px',
  fontWeight: 400,
  lineHeight: '38px',
  margin: '0 0 14px',
  letterSpacing: '-0.2px',
};

const heroName: React.CSSProperties = { color: '#8a6a12' };

const heroCopy: React.CSSProperties = {
  color: '#625a51',
  fontSize: '15px',
  lineHeight: '23px',
  margin: '0',
};

const divider: React.CSSProperties = {
  borderColor: '#ddd2c2',
  margin: '28px 0',
};

const priceCard: React.CSSProperties = {
  backgroundColor: '#fffaf0',
  border: '1px solid #ddd2c2',
  borderRadius: '10px',
  padding: '24px 28px',
  textAlign: 'center',
  margin: '0 0 32px',
};

const accessCodeBox: React.CSSProperties = {
  backgroundColor: '#f4f1eb',
  border: '1px solid #ddd2c2',
  borderRadius: '10px',
  padding: '18px',
  textAlign: 'center',
  margin: '20px 0',
};

const accessCodeLabel: React.CSSProperties = {
  color: '#8c7657',
  fontSize: '11px',
  letterSpacing: '2px',
  textTransform: 'uppercase',
  margin: '0 0 8px',
};

const accessCodeValue: React.CSSProperties = {
  color: '#302719',
  fontSize: '28px',
  fontWeight: 600,
  letterSpacing: '8px',
  margin: '0 0 8px',
};

const accessCodeNote: React.CSSProperties = {
  color: '#625a51',
  fontSize: '13px',
  margin: 0,
};

const priceLabel: React.CSSProperties = {
  color: '#8c7657',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '2px',
  textTransform: 'uppercase',
  margin: '0 0 8px',
};

const priceAmount: React.CSSProperties = {
  color: '#302719',
  fontSize: '38px',
  fontWeight: 500,
  letterSpacing: '-1px',
  margin: '0 0 8px',
};

const priceNote: React.CSSProperties = {
  color: '#64748b',
  fontSize: '12px',
  margin: '0',
};

const nextStepsSection: React.CSSProperties = { margin: '0 0 28px' };

const nextStepsHeading: React.CSSProperties = {
  color: '#0f172a',
  fontSize: '13px',
  fontWeight: 600,
  margin: '0 0 20px',
};

const stepCol: React.CSSProperties = {
  width: '170px',
  textAlign: 'center',
  verticalAlign: 'top',
  padding: '0 8px',
};

const stepDivider: React.CSSProperties = {
  width: '1px',
  backgroundColor: '#ddd2c2',
  verticalAlign: 'top',
};

const stepIcon: React.CSSProperties = {
  color: '#8c7657',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '1px',
  textTransform: 'uppercase',
  margin: '0 0 8px',
};

const stepTitle: React.CSSProperties = {
  color: '#302719',
  fontSize: '13px',
  fontWeight: 600,
  margin: '0 0 6px',
  letterSpacing: '0.5px',
};

const stepText: React.CSSProperties = {
  color: '#625a51',
  fontSize: '12px',
  lineHeight: '18px',
  margin: '0 0 12px',
};

const stepBtn: React.CSSProperties = {
  backgroundColor: '#fbf9f5',
  color: '#302719',
  fontSize: '12px',
  fontWeight: 600,
  padding: '9px 14px',
  borderRadius: '10px',
  border: '1px solid #cdbb9f',
  textDecoration: 'none',
  display: 'inline-block',
};

const stepBtnPrimary: React.CSSProperties = {
  backgroundColor: '#d7b356',
  color: '#302719',
  fontSize: '12px',
  fontWeight: 600,
  padding: '8px 14px',
  borderRadius: '10px',
  textDecoration: 'none',
  display: 'inline-block',
};

const warrantyBox: React.CSSProperties = {
  border: '1px solid #ddd2c2',
  backgroundColor: '#f4f1eb',
  borderRadius: '10px',
  padding: '18px 20px',
  margin: '0 0 28px',
};

const warrantyIcon: React.CSSProperties = {
  color: '#8a6a12',
  fontSize: '11px',
  margin: '0',
  fontWeight: 600,
  letterSpacing: '1px',
};

const warrantyTitle: React.CSSProperties = {
  color: '#302719',
  fontSize: '13px',
  fontWeight: 600,
  margin: '0 0 4px',
  letterSpacing: '0.3px',
};

const warrantyText: React.CSSProperties = {
  color: '#625a51',
  fontSize: '13px',
  lineHeight: '20px',
  margin: '0',
};

const closing: React.CSSProperties = {
  color: '#625a51',
  fontSize: '14px',
  lineHeight: '22px',
  margin: '0 0 24px',
};

const signature: React.CSSProperties = {
  color: '#625a51',
  fontSize: '14px',
  lineHeight: '22px',
  margin: '0',
};

const signatureCompany: React.CSSProperties = {
  color: '#302719',
  fontSize: '15px',
};

const signatureContact: React.CSSProperties = {
  color: '#6c4e22',
  fontSize: '13px',
};
