import { Attachment } from '@/types/lease';
import SignatureForm from '../SignatureForm';

interface PublicSignPageProps {
  searchParams: { token: string };
}

// Generate static params for /signature/[token] to work with output: export
export const generateStaticParams = () => [
  { token: '' },
];

export default function PublicSignPage({ searchParams }: PublicSignPageProps) {
  const token = searchParams.token;
  const stored = typeof window !== 'undefined' ? localStorage.getItem(`esign_${token}`) : null;
  const documentData = stored ? JSON.parse(stored) : null;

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

          <SignatureForm
            attachment={documentData.attachment}
            token={token}
          />
        </div>
      </div>
    </div>
  );
}
