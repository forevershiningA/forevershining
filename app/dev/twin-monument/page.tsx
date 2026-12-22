import { notFound } from 'next/navigation';
import TwinPreview from './TwinPreview';
export default function Page() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <TwinPreview />;
}
