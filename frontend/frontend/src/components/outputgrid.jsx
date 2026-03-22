import React, { useState } from "react";
import Card from "./card.jsx";
import Button from "./button.jsx";
import { FileText, Image, Archive, Download, Eye, X } from "lucide-react";

const BACKEND_API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
export default function OutputFilesGrid({ files = [], onDownload, isComplete, sessionId }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileContent, setFileContent] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleViewFile = async (file) => {
    setSelectedFile(file);
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_API_URL}/api/download/${sessionId}/${file.name}`);
      if (response.ok) {
        const text = await response.text();
        setFileContent(text);
      } else {
        setFileContent("Unable to preview file");
      }
    } catch (error) {
      setFileContent(`Error loading file: ${error.message}`);
    }
    setLoading(false);
  };

  if (!isComplete) {
    return (
      <Card className="p-6">
        <p className="text-gray-600">Output files will appear once completed.</p>
      </Card>
    );
  }

  if (selectedFile && fileContent) {
    return (
      <Card className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Preview: {selectedFile.name}</h2>
          <button
            onClick={() => setSelectedFile(null)}
            className="p-1 hover:bg-gray-200 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="bg-gray-50 p-4 rounded border border-gray-200 max-h-96 overflow-auto font-mono text-sm">
          <pre className="whitespace-pre-wrap break-words">{fileContent}</pre>
        </div>
        <div className="mt-4 flex gap-2">
          <Button
            onClick={() => onDownload && onDownload(selectedFile)}
            className="flex items-center gap-2"
            style={{ background: "#3b82f6" }}
          >
            <Download className="w-4 h-4" />
            Download
          </Button>
          <Button
            onClick={() => setSelectedFile(null)}
            className="flex items-center gap-2"
            style={{ background: "#6b7280" }}
          >
            Back to List
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 flex flex-col h-full">
      <h2 className="text-xl font-semibold mb-4">Output Files</h2>
      <div className="space-y-3 flex-1 overflow-y-auto pr-2 max-h-[400px]">
        {files.length === 0 ? (
          <p className="text-gray-500">No output files yet.</p>
        ) : (
          files.map((file, index) => (
            <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
              <div className="flex items-center gap-3 flex-1">
                {file.type === "csv" && <FileText className="w-5 h-5 text-blue-600" />}
                {file.type === "image" && <Image className="w-5 h-5 text-green-600" />}
                {file.type === "archive" && <Archive className="w-5 h-5 text-purple-600" />}
                {file.type === "pdf" && <FileText className="w-5 h-5 text-red-600" />}
                {!["csv", "image", "archive", "pdf"].includes(file.type) && <FileText className="w-5 h-5 text-gray-600" />}

                <div className="flex-1">
                  <p className="font-semibold text-sm">{file.name}</p>
                  <p className="text-xs text-gray-500">{file.size}</p>
                </div>
              </div>

              <div className="flex gap-2">
                {["csv", "txt"].includes(file.type) && (
                  <Button
                    onClick={() => handleViewFile(file)}
                    className="flex items-center gap-2"
                    style={{ background: "#10b981" }}
                    title="Preview file"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                )}
                <Button
                  onClick={() => onDownload && onDownload(file)}
                  className="flex items-center gap-2"
                  style={{ background: "#3b82f6" }}
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
