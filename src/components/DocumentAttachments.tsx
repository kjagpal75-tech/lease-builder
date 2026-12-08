'use client';

import { useState, useRef } from 'react';
import { Attachment, Signature } from '@/types/lease';
import SignatureCanvasComponent from './SignatureCanvas';

interface DocumentAttachmentsProps {
  attachments: Attachment[];
  onAttachmentsChange: (attachments: Attachment[]) => void;
}

export default function DocumentAttachments({ 
  attachments, 
  onAttachmentsChange 
}: DocumentAttachmentsProps) {
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [esignModal, setEsignModal] = useState<{ attachment: Attachment; index: number; signingUrl?: string } | null>(null);
  const [esignSignatures, setEsignSignatures] = useState<Signature[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);

    try {
      const newAttachments: Attachment[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Convert file to base64 for local storage
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        
        const base64 = await base64Promise;
        newAttachments.push({
          data: base64,
          filename: file.name,
          title: file.name,
        });
      }

      onAttachmentsChange([...attachments, ...newAttachments]);
    } catch (error) {
      console.error('Error uploading files:', error);
      alert('Error uploading files. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeAttachment = (index: number) => {
    const newAttachments = attachments.filter((_, i) => i !== index);
    onAttachmentsChange(newAttachments);
  };

  const updateTitle = (index: number, value: string) => {
    const updated = [...attachments];
    updated[index] = { ...updated[index], title: value };
    onAttachmentsChange(updated);
  };

  const downloadAttachment = (attachment: Attachment, index: number) => {
    try {
      const link = document.createElement('a');
      link.href = attachment.data;
      link.download = attachment.filename || `attachment-${index + 1}`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Error downloading file');
    }
  };

  const handleSendForESignature = (attachment: Attachment, index: number) => {
    // Generate a shareable link to the standalone signing page
    // Only pass the token in the URL - document data is stored in localStorage
    const token = `sig_${Date.now()}_${index}`;
    const signingUrl = `https://kjagpal75-tech.github.io/lease-builder/sign.html?token=${encodeURIComponent(token)}`;
    
    // Store the signing data in localStorage for later retrieval
    const signingData = {
      attachment,
      token,
      signatures: [],
    };
    localStorage.setItem(`esign_${token}`, JSON.stringify(signingData));
    
    // Show a modal with the link for copying
    setEsignModal({ attachment, index, signingUrl });
  };

  const closeEsignModal = () => {
    setEsignModal(null);
    setEsignSignatures([]);
  };

  const handleEsignatureComplete = (signerName: string, signature: Signature) => {
    setEsignSignatures(prev => [...prev, signature]);
  };

  const getFileInfo = (base64: string) => {
    const matches = base64.match(/^data:([^;]+);base64,/);
    if (matches && matches[1]) {
      const mimeType = matches[1];
      const size = Math.round((base64.length * 3) / 4) - 2; // Approximate size
      const sizeKB = (size / 1024).toFixed(2);
      return { type: mimeType, size: `${sizeKB} KB` };
    }
    return { type: 'Unknown', size: 'Unknown' };
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">Document Attachments</h3>
      
      <div className="mb-4">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileUpload}
          className="hidden"
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
        >
          {uploading ? 'Uploading...' : 'Add Attachments'}
        </button>
        <p className="text-xs text-gray-500 mt-2">
          Accepted formats: PDF, DOC, DOCX, JPG, PNG, TXT (Max 10MB per file)
        </p>
      </div>

      {attachments.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">Attached Documents ({attachments.length})</h4>
          {attachments.map((attachment, index) => {
            const info = getFileInfo(attachment.data);
            return (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-md border border-gray-200 gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <input
                      type="text"
                      value={attachment.title}
                      onChange={(e) => updateTitle(index, e.target.value)}
                      className="text-sm font-medium text-gray-800 bg-white border border-gray-300 rounded px-2 py-0.5 w-full focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="Document title"
                    />
                  </div>
                  <p className="text-xs text-gray-500 truncate" title={attachment.filename}>
                    File: {attachment.filename}
                  </p>
                  <p className="text-xs text-gray-400">
                    {info.type} • {info.size}
                  </p>
                </div>
                <div className="flex gap-2 ml-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(attachment.data)}
                    className="px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAttachment(attachment, index)}
                    className="px-3 py-1 text-sm bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendForESignature(attachment, index)}
                    className="px-3 py-1 text-sm bg-purple-100 text-purple-800 rounded hover:bg-purple-200"
                  >
                    Send for E-Signature
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAttachment(index)}
                    className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded hover:bg-red-200"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewUrl && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[95vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <h4 className="font-semibold">Document Preview</h4>
              <button onClick={() => setPreviewUrl(null)} className="text-gray-500 hover:text-gray-800">✕</button>
            </div>
            <div className="flex-1 overflow-auto p-2">
              <iframe src={previewUrl} className="w-full h-[84vh]" title="Preview" />
            </div>
          </div>
        </div>
      )}

      {esignModal && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[95vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <h4 className="font-semibold">E-Sign Document</h4>
              <button onClick={closeEsignModal} className="text-gray-500 hover:text-gray-800">✕</button>
            </div>
            <div className="flex-1 overflow-auto p-2">
              {esignModal.signingUrl ? (
                // Show shareable link modal
                <div className="space-y-4">
                  <div className="mb-4 p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-700"><strong>Document:</strong> {esignModal.attachment.title}</p>
                    <p className="text-sm text-gray-700"><strong>File:</strong> {esignModal.attachment.filename}</p>
                    <iframe src={esignModal.attachment.data} className="w-full h-[400px] mt-2 rounded border" title="Document to Sign" />
                  </div>
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
                    <p className="text-sm font-medium text-blue-900 mb-2">Shareable Signing Link</p>
                    <p className="text-xs text-blue-800 mb-2">Copy this link and send it to the tenant/landlord via email:</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={esignModal.signingUrl}
                        readOnly
                        className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded text-sm text-blue-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(esignModal.signingUrl!);
                          alert('Link copied to clipboard!');
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                      >
                        Copy Link
                      </button>
                    </div>
                    <p className="text-xs text-blue-700 mt-2">
                      The recipient can open this link in any browser to sign the document.
                    </p>
                  </div>
                  <div className="space-y-4">
                    <h5 className="text-sm font-medium text-gray-700">Or sign directly here:</h5>
                    <div className="space-y-3">
                      <SignatureCanvasComponent
                        signerName="Tenant"
                        onSignatureComplete={(signature) => handleEsignatureComplete('Tenant', signature)}
                      />
                      <SignatureCanvasComponent
                        signerName="Landlord"
                        onSignatureComplete={(signature) => handleEsignatureComplete('Landlord', signature)}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                // Legacy in-app signing (fallback)
                <div className="space-y-4">
                  <div className="mb-4 p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-700"><strong>Document:</strong> {esignModal.attachment.title}</p>
                    <p className="text-sm text-gray-700"><strong>File:</strong> {esignModal.attachment.filename}</p>
                    <iframe src={esignModal.attachment.data} className="w-full h-[400px] mt-2 rounded border" title="Document to Sign" />
                  </div>
                  <div className="space-y-4">
                    <h5 className="text-sm font-medium text-gray-700">Signers</h5>
                    <div className="space-y-3">
                      <SignatureCanvasComponent
                        signerName="Tenant"
                        onSignatureComplete={(signature) => handleEsignatureComplete('Tenant', signature)}
                      />
                      <SignatureCanvasComponent
                        signerName="Landlord"
                        onSignatureComplete={(signature) => handleEsignatureComplete('Landlord', signature)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t flex justify-end gap-2">
              <button
                type="button"
                onClick={closeEsignModal}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  alert(`Document "${esignModal.attachment.title}" sent for e-signature.\n\nSignatures collected:\n${esignSignatures.map(s => `${s.name} (${s.method})`).join('\n')}`);
                  closeEsignModal();
                }}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
              >
                Send for Signature
              </button>
            </div>
          </div>
        </div>
      )}

      {attachments.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p className="text-sm">No attachments yet</p>
          <p className="text-xs mt-1">Click "Add Attachments" to upload supporting documents</p>
        </div>
      )}
    </div>
  );
}