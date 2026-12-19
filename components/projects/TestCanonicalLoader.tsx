'use client';

import { useState } from 'react';
import {
  loadCanonicalDesignIntoEditor,
  fetchCanonicalDesign,
  type CanonicalDesignData,
} from '#/lib/saved-design-loader-utils';

const DEFAULT_DESIGN_ID = '1725769905504';

export default function TestCanonicalLoader() {
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const handleLoadDesign = async () => {
    setStatus('Loading...');
    setError('');

    try {
      const canonicalData = await fetchCanonicalDesign(DEFAULT_DESIGN_ID);
      if (!canonicalData) {
        throw new Error('No canonical design found');
      }
      console.log('Canonical data:', canonicalData);

      setStatus('Data fetched, loading into editor...');

      await loadCanonicalDesignIntoEditor(canonicalData, {
        clearExisting: true,
      });

      setStatus('✅ Successfully loaded canonical design!');
      console.log('Design loaded successfully');
    } catch (err: any) {
      const errorMsg = err.message || String(err);
      setError(errorMsg);
      setStatus('❌ Failed to load');
      console.error('Load error:', err);
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md rounded-lg border-2 border-blue-500 bg-white p-4 shadow-lg">
      <h3 className="mb-2 text-lg font-bold">Canonical Design Loader Test</h3>

      <button
        onClick={handleLoadDesign}
        className="mb-2 w-full rounded bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
      >
        Load Design: {DEFAULT_DESIGN_ID}
      </button>

      {status && (
        <div className="mt-2 rounded bg-gray-100 p-2 text-sm">
          <strong>Status:</strong> {status}
        </div>
      )}

      {error && (
        <div className="mt-2 rounded bg-red-100 p-2 text-sm text-red-800">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="mt-2 text-xs text-gray-600">
        Check browser console for detailed logs
      </div>
    </div>
  );
}
