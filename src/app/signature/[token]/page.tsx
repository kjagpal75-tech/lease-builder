'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { Attachment, Signature } from '@/types/lease';
import SignatureCanvasComponent from '@/components/SignatureCanvas';

interface PublicSignPageProps {
  searchParams: Promise<{ token: string }>;
}

// Generate static params for /signature/[token] to work with output: export
export const generateStaticParams = () => [
  { token: '' },
];

export default function PublicSignPage({ searchParams }: PublicSignPageProps) {
  const router = useRouter();
  const resolvedSearchParams = use(searchParams);
  const [documentData, setDocumentData] = useState<{ attachment: Attachment; leaseId: string; signerType: 'tenant' | 'landlord' } | null>(null);
  const [signatures, setSignatures] = useState<Signature[]>([]);
  const [isSigned, setIsSigned] = useState(false);
  const [signerName, setSignerName] = useState('');

  useEffect(() => {
    // In a real implementation, this would fetch from a server using the token
    // For now, we'll use localStorage to share data between the app and this page
    const token = resolvedSearchParams.token;
    const stored = localStorage.getItem(`esign_${token}`);
    if (stored) {
      try {
        const data = JSON.parse(stored);
        setDocumentData(data);
      } catch (e) {
        console.error('Error parsing signing data:', e);
      }
    }
  }, [resolvedSearchParams.token]);

  const handleSignatureComplete = (signature: Signature) => {
    setSignatures(prev => [...prev, signature]);
  };

  const handleSubmit = () => {
    if (!signerName.trim()) {
      alert('Please enter your full legal name');
      return;
    }
    if (!documentData) return;

    const signature: Signature = {
      name: signerName.trim(),
      signatureData: signatures.length > 0 ? signatures[signatures.length - 1].signatureData : '',
      date: new Date().toISOString(),
      ipAddress: 'Public Signing Link',
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'Unknown',
      method: 'digital',
    };

    // Save signature back to localStorage so the main app can retrieve it
    const updatedData = {
      ...documentData,
      signatures: [...signatures, signature],
    };
    localStorage.setItem(`esign_${resolvedSearchParams.token}`, JSON.stringify(updatedData));

    setIsSigned(true);
  };

  if (!documentData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Document Not Found</h1>
          <p className="text-gray-600 mt-2">The signing link may be invalid or expired.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Sign Document</h1>
            <p className="text-gray-600 mt-2">
              {documentData.attachment.title} ({documentData.attachment.filename})
            </p>
          </div>

          <div className="mb-6 p-4 bg-gray-50 rounded-md border border-gray-200">
            <p className="text-sm text-gray-700"><strong>Document:</strong> {documentData.attachment.title}</p>
            <p className="text-sm text-gray-700"><strong>File:</strong> {documentData.attachment.filename}</p>
            <iframe
              src={documentData.attachment.data}
              className="w-full h-[400px] mt-2 rounded border"
              title="Document to Sign"
            />
          </div>

          {!isSigned ? (
            <>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="Enter your full legal name"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sign in the box below *
                </label>
                <div className="border-2 border-gray-300 rounded-lg overflow-hidden">
                  <SignatureCanvasComponent
                    signerName={signerName || 'Signer'}
                    onSignatureComplete={handleSignatureComplete}
                  />
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={!signerName.trim() || signatures.length === 0}
                className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                Submit Signature
              </button>
            </>
          ) : (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
              <h2 className="text-xl font-bold text-green-900 mb-2">✓ Signature Submitted</h2>
              <p className="text-green-700">
                Thank you, {signerName}. Your signature has been recorded for this document.
              </p>
              <p className="text-sm text-green-600 mt-2">
                The document owner will be notified that you have signed.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}