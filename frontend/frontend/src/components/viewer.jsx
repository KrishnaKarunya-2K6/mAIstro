import React, { useState } from "react";
import Card from "./card.jsx";
import { Terminal, CheckCircle2, AlertCircle, Info, Copy, Check } from "lucide-react";

export default function AgentExecutionViewer({ logs = [], status }) {
  const [copiedIndex, setCopiedIndex] = useState(null);

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <Card className="max-h-[600px] overflow-y-auto">
      <h2 className="text-xl font-semibold mb-4">Execution Logs</h2>

      {logs.length === 0 && (
        <p className="text-gray-500">Waiting for updates...</p>
      )}

      {logs.map((log, index) => (
        <div key={index} className="border-b py-3">
          <div className="flex items-center gap-2 mb-2">
            {log.type === "success" ? (
              <CheckCircle2 className="text-green-600 w-5 h-5" />
            ) : log.type === "error" ? (
              <AlertCircle className="text-red-600 w-5 h-5" />
            ) : log.type === "code" ? (
              <Terminal className="text-purple-600 w-5 h-5" />
            ) : (
              <Info className="text-blue-600 w-5 h-5" />
            )}

            <span className="font-semibold text-sm">{log.agent}</span>

            {log.type === "code" && (
              <button
                onClick={() => copyToClipboard(log.message, index)}
                className="ml-auto p-1 hover:bg-gray-200 rounded text-sm flex items-center gap-1"
              >
                {copiedIndex === index ? (
                  <>
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-green-600">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}
          </div>

          {log.type === "code" ? (
            <div className="ml-8 bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto">
              <pre className="text-xs font-mono whitespace-pre-wrap break-words">
                {log.message}
              </pre>
            </div>
          ) : (
            <p className="text-gray-700 ml-8 text-sm">{log.message}</p>
          )}
        </div>
      ))}
    </Card>
  );
}
