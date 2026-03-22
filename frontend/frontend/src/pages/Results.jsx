import React, { useEffect, useState } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "../components/button.jsx";
import Card from "../components/card.jsx";
import AgentExecutionViewer from "../components/viewer.jsx";
import OutputFilesGrid from "../components/outputgrid.jsx";
import { ArrowLeft, Download, FileText, Home, CheckCircle2, Loader2, AlertCircle } from "lucide-react";

// Backend API Configuration
const BACKEND_API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export default function Results() {
  const { state } = useLocation() || {};
  const navigate = useNavigate();
  const prompt = state?.prompt || "";
  const initialSessionId = state?.sessionId || "";
  const modelParam = state?.model || "Gemini/Gemini-pro-latest";

  const [logs, setLogs] = useState([]);
  const [outputFiles, setOutputFiles] = useState([]);
  const [status, setStatus] = useState("running");
  const [progress, setProgress] = useState(0);
  const [wsConnection, setWsConnection] = useState(null);
  const [model, setModel] = useState(modelParam);
  const [sessionId, setSessionId] = useState(initialSessionId);

  useEffect(() => {
    if (!prompt) {
      // Redirect to home if no prompt (e.g. page refresh)
      navigate("/");
      return;
    }

    setModel(modelParam);
    startExecution(prompt, modelParam);
  }, [prompt, modelParam, navigate]);

  // Separate effect for cleanup
  useEffect(() => {
    return () => {
      if (wsConnection) {
        wsConnection.close();
      }
    };
  }, [wsConnection]);

  const startExecution = async (promptText, modelName) => {
    try {
      // First, make the API call to get the actual sessionId from backend
      const response = await fetch(`${BACKEND_API_URL}/api/execute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: promptText,
          model: modelName,
          file_urls: [],
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to start execution");
      }

      const data = await response.json();
      const actualSessionId = data.session_id;
      setSessionId(actualSessionId);

      // Now connect WebSocket with the ACTUAL sessionId from backend
      const wsUrl = BACKEND_API_URL.replace("http", "ws").replace("https", "wss");
      const ws = new WebSocket(`${wsUrl}/ws/${actualSessionId}`);

      ws.onopen = () => {
        console.log("WebSocket connected with session:", actualSessionId);
        setWsConnection(ws);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("WebSocket message received:", data);

          if (data.type === "log") {
            setLogs((prev) => [
              ...prev,
              {
                timestamp: new Date(data.timestamp || Date.now()),
                agent: data.agent || "System",
                message: data.message || "",
                type: data.log_type || "info",
              },
            ]);
          } else if (data.type === "code") {
            // Handle Python code messages
            setLogs((prev) => [
              ...prev,
              {
                timestamp: new Date(data.timestamp || Date.now()),
                agent: "Generated Code",
                message: data.code || "",
                type: "code",
              },
            ]);
          } else if (data.type === "progress") {
            setProgress(data.progress || 0);
          } else if (data.type === "status") {
            setStatus(data.status || "running");
          } else if (data.type === "output_files") {
            if (Array.isArray(data.files)) {
              setOutputFiles(data.files);
            }
          } else if (data.type === "error") {
            setStatus("error");
            setLogs((prev) => [
              ...prev,
              {
                timestamp: new Date(data.timestamp || Date.now()),
                agent: "Error",
                message: data.message || "Unknown error",
                type: "error",
              },
            ]);
          }
        } catch (e) {
          console.error("Error parsing WebSocket message:", e);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        setStatus("error");
        setLogs((prev) => [
          ...prev,
          {
            timestamp: new Date(),
            agent: "System",
            message: "WebSocket connection error. Please check if the backend is running.",
            type: "error",
          },
        ]);
      };

      ws.onclose = () => {
        console.log("WebSocket closed");
        if (status !== "completed" && status !== "error") {
          // Only complete if we haven't errored
          // setStatus("completed"); 
        }
      };
    } catch (error) {
      console.error("Error starting execution:", error);
      setStatus("error");
      setLogs(prev => [...prev, {
        timestamp: new Date(),
        agent: "System",
        message: `Connection failed: ${error.message}. Make sure the backend is running on port 5000.`,
        type: "error"
      }]);
    }
  };

  const handleDownloadAll = async () => {
    try {
      const response = await fetch(
        `${BACKEND_API_URL}/api/download-all/${sessionId}`
      );
      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `maistro_results_${sessionId}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
      alert("Failed to download files");
    }
  };

  const handleDownloadFile = async (file) => {
    try {
      // Use the new backend API endpoint
      const downloadUrl = `${BACKEND_API_URL}/api/download/${sessionId}/${file.name}`;
      const response = await fetch(downloadUrl);

      if (!response.ok) {
        throw new Error(`Download failed: ${response.statusText}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
      alert(`Failed to download ${file.name}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button
                className="flex items-center gap-2"
                style={{ background: "#6366f1" }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </Link>
            <div className="h-6 w-px bg-slate-300" />
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Analysis Results
              </h1>
              <p className="text-slate-600 text-sm mt-1">
                Real-time execution monitoring
              </p>
            </div>
          </div>

          {status === "completed" && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <Button
                onClick={handleDownloadAll}
                className="flex items-center gap-2"
                style={{ background: "linear-gradient(to right, #16a34a, #059669)" }}
              >
                <Download className="w-4 h-4" />
                Download All Files
              </Button>
            </motion.div>
          )}
        </div>

        {/* Status Banner */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <Card
            className="border-l-4 p-6"
            style={{
              borderLeft:
                status === "running"
                  ? "4px solid #3b82f6"
                  : status === "completed"
                    ? "4px solid #16a34a"
                    : "4px solid #dc2626",
              background:
                status === "running"
                  ? "rgba(59, 130, 246, 0.05)"
                  : status === "completed"
                    ? "rgba(22, 163, 74, 0.05)"
                    : "rgba(220, 38, 38, 0.05)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {status === "running" && (
                  <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                )}
                {status === "completed" && (
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                )}
                {status === "error" && (
                  <AlertCircle className="w-6 h-6 text-red-600" />
                )}
                <div>
                  <h3 className="font-semibold text-lg text-slate-900">
                    {status === "running" && "Analysis In Progress..."}
                    {status === "completed" && "Analysis Complete"}
                    {status === "error" && "Analysis Failed"}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    {status === "running" &&
                      `Processing your request • ${Math.round(progress)}% complete`}
                    {status === "completed" &&
                      "All agents have completed their tasks successfully"}
                    {status === "error" &&
                      "An error occurred during execution. Check logs for details."}
                  </p>
                </div>
              </div>

              {status === "running" && (
                <div className="w-48">
                  <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          <AgentExecutionViewer logs={logs} status={status} />
          <OutputFilesGrid
            files={outputFiles}
            onDownload={handleDownloadFile}
            isComplete={status === "completed"}
            sessionId={sessionId}
          />
        </div>

        {/* Prompt Reference */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-6">
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-semibold text-slate-900">
                Configuration
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-slate-700 mb-2">
                  Model
                </h4>
                <p className="text-sm text-slate-600">{model}</p>
                <p className="text-xs text-slate-500 mt-1">
                  The AI model used to orchestrate the multi-agent system. This
                  model coordinates specialized agents to execute your analysis
                  task.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-slate-700 mb-2">
                  Prompt
                </h4>
                <p className="text-xs text-slate-500 mb-2">
                  Your natural language instruction that tells mAIstro what
                  analysis to perform.
                </p>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <pre className="text-sm text-slate-700 whitespace-pre-wrap font-mono">
                    {prompt}
                  </pre>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-slate-700 mb-2">
                  Session ID
                </h4>
                <p className="text-xs text-slate-600 font-mono">{sessionId}</p>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
