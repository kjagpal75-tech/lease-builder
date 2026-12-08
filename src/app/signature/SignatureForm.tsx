import { useEffect, useState } from 'react';
import SignatureCanvasComponent from '@/components/SignatureCanvas';
import { Signature } from '@/types/lease';

interface SignatureFormProps {
  attachment: { data: string; filename: string; title: string };
  token: string;
}

export default function SignatureForm({ attachment, token }: SignatureFormProps) {
  const [signerName, setSignerName] = useState<string>('');
  const [signatures, setSignatures] = useState<Signature[]>([]);
  const [isSigned, setIsSigned] = useState(false);

  // Load existing signatures from localStorage on mount
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(`esign_${token}`) : null;
    if (stored) {
      try {
        const data = JSON.parse(stored);
        if (data.signatures) {
          setSignatures(data.signatures);
        }
        if (data.signerName) {
          setSignerName(data.signerName);
        }
        setIsSigned(data.signatures && data.signatures.length > 0);
      } catch (e) {
        console.error('Error parsing signing data:', e);
      }
    }
  }, [token]);

  const handleSignatureComplete = (signature: Signature) => {
    setSignatures(prev => [...prev, signature]);
  };

  const handleSubmit = () => {
    if (!signerName.trim()) {
      alert('Please enter your full legal name');
      return;
    }
    if (signatures.length === 0) {
      alert('Please sign in the box below');
      return;
    }

    const signature: Signature = {
      name: signerName.trim(),
      signatureData: signatures[signatures.length - 1].signatureData,
      date: new Date().toISOString(),
      ipAddress: 'Public Signing Link',
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'Unknown',
      method: 'digital',
    };

    // Save signature back to localStorage so the main app can retrieve it
    const updatedData = {
      attachment,
      signatures: [...signatures, signature],
    };
    localStorage.setItem(`esign_${token}`, JSON.stringify(updatedData));

    setIsSigned(true);
  };

  return (
    <div className="space-y-4">
      <div className="mb-4 p-4 bg-gray-50 rounded-md border border-gray-200">
        <p className="text-sm text-gray-700"><strong>Document:</strong> {attachment.title}</p>
        <p className="text-sm text-gray-700"><strong>File:</strong> {attachment.filename}</p>
        <iframe
          src={attachment.data}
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
  );
}