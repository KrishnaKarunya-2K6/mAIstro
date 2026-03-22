import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/button.jsx";
import Textarea from "../components/textarea.jsx";
import Card from "../components/card.jsx";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "../components/select.jsx";
import { Sparkles, ArrowRight, FileText, Brain, Stethoscope, Activity } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const examplePrompts = {
  "CT Radiomics ": `Extract shape and first order radiomic features for the CT scans in: "tests/test_radiomic_extractor_agent/ct/images".
The respective masks are here: "tests/test_radiomic_extractor_agent/ct/labels".
Save the results here: "tests/test_radiomic_extractor_agent/ct/results_specific_features_and_filters". 
Use the followng filters: Exponential, Gradient, LBP2D.'`,

  "MRI Radiomics ": `Perform a comprehensive radiomic feature extraction for the MR scans in: "tests/test_radiomic_extractor_agent/mri/mama_mia/images_pre_contrast".
The respective masks are here: "tests/test_radiomic_extractor_agent/mri/mama_mia/labels". 
Save the results here: "tests/test_radiomic_extractor_agent/mri/mama_mia/results_pre_contrast".`,

  "EDA": `Perform comprehensive EDA for the file: data/tabulated_datasets/classification/heart_disease_classification.csv.
Save the output here: "tests/test_eda_agent/heart_disease_eda_results".`,

  "Image Segmentation - nnUNet": `Train a segmentation 3d full res for the dataset in: "nnUNet_paths/nnUNet_raw/Dataset020". For fold 1.`,

  "Total segmentation": `Use TotalSegmentator with the total task to segment only the spleen from the CT scan at "tests/test_totalsegmentator/ct_input/1_0000.nii.gz". 
Save the mask to "tests/test_totalsegmentator/ct_output/spleen".`,

  "Feature Selection": `Perform feature importance analysis for the file: "data/tabulated_datasets/classification/breast_cancer_wisconsin_diagnosis_dataset.csv".
Save three csv files with the top 5, 10 and 20 features here: "tests/test_feature_selection_agent/results_breast_wisconsin_new".
Targert column is "diagnosis".`,

  "Classification - Training (Tabulated Data)": `Train a classification model using the tabulated data: "data/tabulated_datasets/classification/breast_cancer_wisconsin_diagnosis_dataset.csv".
Target column: "diagnosis". Exclude lightgbm classifier. Set normalization and transormation to False.
Save the results here: "tests/test_classification_agent/breast_cancer_wisconsin".
Deploy the proper agent for this task.`,

  "Classification - Inference (Tabulated Data)": `Use the classification model: tests/test_classification_agent/breast_cancer_wisconsin/models/tuned_model_1/tuned_model_1.pkl 
Make predictions using the predictors in the file: data/tabulated_datasets/inference_test_data/breast_cancer_wisconsin_inference.csv 
The ground truth values are in the column: "diagnosis"
Output directory: tests/test_classification_agent/Inference_results/breast_cancer_model_1
Deploy the proper agent for this task.`,

  "Regression - Training (Tabulated Data)": `Train a regression model using the file: data/tabulated_datasets/regression/Life-Expectancy-Data-Updated.csv. 
Exclude "lightgbm".
Target column: "Life_expectancy".
Save the results here: tests/test_regression_agent/life_expectancy
Train a regression model using the file: data/tabulated_datasets/regression/Life-Expectancy-Data-Updated.csv. 
Exclude "lightgbm".
Target column: "Life_expectancy".
Save the results here: tests/test_regression_agent/life_expectancy`,

  "Regression - Inference (Tabulated Data)": `Use the regression model: tests/test_regression_agent/life_expectancy/models/tuned_model_1/tuned_model_1.pkl
Make predictions using the predictors in the file: data/tabulated_datasets/inference_test_data/life_expectancy_inference_with_gt.csv
The ground truth values are in the column: "Life_expectancy"
Output directory: tests/test_regression_agent/inference_results/results_prompt_1`,

  "Image Classification - Training": `Deploy the appropriate agent and tool to train a classification resnet18 model. 
The train dataset directory: "data/image_datasets/dataset_pneumoniamnist_28/train",  
the validation dataset directory: "data/image_datasets/dataset_pneumoniamnist_28/val",
the test dataset directory: "data/image_datasets/dataset_pneumoniamnist_28/test", 
Number of classes 2. 
Use a batch size of 64. Number of epochs: 60
Output directory: "tests/test_image_classification_agent/pneumoniamnist_28/output/resnet18_ict_prompt_1"`,

  "Image Classification - Inference": `Use the resnet18 model available here: "tests/test_image_classification_agent/pneumoniamnist_28/output/resnet18_ict_prompt_1/best_model.pt", 
to classify the images in this folder: "data/image_datasets_inference/pneumoniamnist_28_inference/test_images".
The number of classes is 2. 
The ground truth labels for the evaluation are availabe here:"data/image_datasets_inference/pneumoniamnist_28_inference/gt_test_labels.csv".
Save the evaluation output in this directory: "tests/test_image_classification_agent/pneumoniamnist_28/inference_results". 
Deploy the appropriate agent and tool for this task.
"""`,

  "Post Deployment - Drift Detection": `PHASE 1: LOGGING PRODUCTION DATA
1. Read the latest batch of model predictions from the inference output file:
"tests/test_classification_agent/Inference_results/breast_cancer_model_1/predictions.csv"

2. Log these records into the centralized production monitoring log at:
"monitoring/logs/breast_cancer_production_history.csv"
- Extract the input features and the predicted "Label"
- Assign the model version "v1.0-prod" to these entries

PHASE 2: DRIFT DETECTION
3. Perform a data drift analysis to check the health of the deployment.
- Reference Data (Original Training): "data/tabulated_datasets/classification/breast_cancer_wisconsin_diagnosis_dataset.csv"
- Current Data (Production Logs): "monitoring/logs/breast_cancer_production_history.csv"
- Target Column: "diagnosis"

4. Save the HTML drift report to:
"monitoring/reports/drift_report_batch_01.html"`,

  "Radiomic Interpretation": `I want to analyze the new, specific radiomic features I just extracted.
The features file is located at: 
'tests/test_radiomic_extractor_agent/ct/results_specific_features_and_filters/radiomic_features_label_1.csv'

My clinical outcomes file is still: 
'my_outcomes.csv'

Please run an analysis to find which features (shape, first order, exponential, gradient, or LBP2D)
are associated with the 'Responded_to_Chemo' column, using 'Yes' and 'No' as the groups.

Format your output as a professional research summary.

FINALLY:
You MUST use the 'save_text_file' tool to save your summary to 'biomarker_report_1.md'.
Do NOT try to use python's open() function.`,

};

const capabilities = [
  {
    icon: Activity,
    title: "Radiomic Analysis",
    desc: "Extract features from CT/MRI scans",
    details:
      "Advanced radiomic feature extraction using PyRadiomics. Supports comprehensive analysis including shape features, first-order statistics, and texture features (GLCM, GLRLM, GLSZM, NGTDM, GLDM). Compatible with CT, MRI, and multi-parametric imaging with customizable filters.",
  },
  {
    icon: Brain,
    title: "Multi-Agent System",
    desc: "10 specialized AI agents working together",
    details:
      "Autonomous orchestration of specialized agents: Radiomic Extraction Agent, EDA Agent, Feature Selection Agent, nnU-Net Agent, TotalSegmentator Agent, PyCaret Classification Agent, PyCaret Regression Agent, Image Classification Agent, Post Deployment - Drift Detection Agent, and Radiomic Interpretation Agent.",
  },
  {
    icon: Stethoscope,
    title: "Medical Imaging",
    desc: "nnUNet & TotalSegmentator integration",
    details:
      "State-of-the-art medical image segmentation using nnU-Net for custom model training and TotalSegmentator for full-body organ segmentation. Supports 3D medical imaging workflows.",
  },
  {
    icon: FileText,
    title: "Data Analysis",
    desc: "EDA, classification & regression models",
    details:
      "Comprehensive exploratory data analysis with automated statistical summaries, correlation analysis, and visualization generation. Build and deploy models using PyCaret framework.",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");
  const [selectedExample, setSelectedExample] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [isDark, setIsDark] = useState(false);

  const handleExampleSelect = (value) => {
    setSelectedExample(value);
    setPrompt(examplePrompts[value] || "");
  };

  const handleSubmit = () => {
    if (!prompt.trim()) {
      alert("Please enter a prompt");
      return;
    }

    setIsProcessing(true);

    try {
      const sessionId = Date.now().toString();
      navigate("/results", {
        state: { prompt, sessionId },
      });
    } catch (error) {
      alert("Failed to start analysis");
      console.error(error);
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="min-h-screen transition-colors duration-500"
      style={{
        background: isDark
          ? "linear-gradient(to bottom right, #0f172a, #1e1b4b, #1e293b)"
          : "linear-gradient(to bottom right, #f8fafc, #ffffff, #eff6ff)",
      }}
    >
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-1/4 -left-20 w-96 h-96 rounded-full blur-3xl animate-pulse"
          style={{
            background: isDark
              ? "rgba(99, 102, 241, 0.15)"
              : "rgba(191, 219, 254, 0.3)",
          }}
        />
        <div
          className="absolute bottom-1/4 -right-20 w-96 h-96 rounded-full blur-3xl animate-pulse"
          style={{
            background: isDark
              ? "rgba(168, 85, 247, 0.15)"
              : "rgba(216, 180, 254, 0.3)",
            animationDelay: "700ms",
          }}
        />
      </div>

      {/* Theme Toggle */}
      <div className="fixed top-6 right-6 z-50">
        <button
          onClick={() => setIsDark(!isDark)}
          className="p-2 rounded-lg transition-colors"
          style={{
            background: isDark ? "rgba(30, 41, 59, 0.8)" : "rgba(255, 255, 255, 0.8)",
            color: isDark ? "#f1f5f9" : "#0f172a",
          }}
        >
          {isDark ? "☀️" : "🌙"}
        </button>
      </div>

      <div className="relative max-w-6xl mx-auto px-6 py-12">
        {/* Logo & Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center justify-center mb-6">
            <h1
              className="text-5xl font-bold"
              style={{
                color: isDark ? "#a5b4fc" : "#475569",
              }}
            >
              mAIstro
            </h1>
          </div>

          <p
            className="text-xl max-w-2xl mx-auto leading-relaxed"
            style={{
              color: isDark ? "#cbd5e1" : "#475569",
            }}
          >
            Multi-Agent AI Platform for Medical Imaging & Clinical Data Analysis
          </p>
        </motion.div>

        {/* Capabilities Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12"
        >
          {capabilities.map((cap, idx) => (
            <motion.div
              key={idx}
              onMouseEnter={() => setHoveredCard(idx)}
              onMouseLeave={() => setHoveredCard(null)}
              className="relative"
            >
              <motion.div
                animate={{
                  scale: hoveredCard === idx ? 1.02 : 1,
                  y: hoveredCard === idx ? -8 : 0,
                }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card
                  className="p-6 text-center transition-all duration-300 cursor-pointer"
                  style={{
                    background: isDark
                      ? hoveredCard === idx
                        ? "linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(51, 65, 85, 0.95))"
                        : "rgba(30, 41, 59, 0.8)"
                      : hoveredCard === idx
                        ? "linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(248, 250, 252, 0.95))"
                        : "rgba(255, 255, 255, 0.8)",
                    backdropFilter: "blur(12px)",
                    borderWidth: "2px",
                    borderColor: isDark
                      ? hoveredCard === idx
                        ? "#6366f1"
                        : "rgba(71, 85, 105, 0.3)"
                      : hoveredCard === idx
                        ? "#818cf8"
                        : "rgba(226, 232, 240, 0.5)",
                    boxShadow: hoveredCard === idx
                      ? isDark
                        ? "0 20px 50px -12px rgba(99, 102, 241, 0.4), 0 0 30px rgba(99, 102, 241, 0.2)"
                        : "0 20px 50px -12px rgba(99, 102, 241, 0.25), 0 0 30px rgba(129, 140, 248, 0.15)"
                      : isDark
                        ? "0 10px 30px -10px rgba(0, 0, 0, 0.5)"
                        : "0 4px 15px rgba(0, 0, 0, 0.08)",
                  }}
                >
                  <cap.icon
                    className="w-8 h-8 mx-auto mb-3"
                    style={{
                      color: isDark ? "#a5b4fc" : "#6366f1",
                    }}
                  />
                  <h3
                    className="font-semibold mb-1"
                    style={{
                      color: isDark ? "#f1f5f9" : "#0f172a",
                    }}
                  >
                    {cap.title}
                  </h3>
                  <p
                    className="text-sm"
                    style={{
                      color: isDark ? "#cbd5e1" : "#475569",
                    }}
                  >
                    {cap.desc}
                  </p>

                  <AnimatePresence>
                    {hoveredCard === idx && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: "auto", marginTop: 16 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div
                          className="pt-3 border-t"
                          style={{
                            borderColor: isDark
                              ? "rgba(71, 85, 105, 0.3)"
                              : "rgba(226, 232, 240, 0.8)",
                          }}
                        >
                          <p
                            className="text-xs text-left leading-relaxed"
                            style={{
                              color: isDark ? "#94a3b8" : "#64748b",
                            }}
                          >
                            {cap.details}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            </motion.div>
          ))}
        </motion.div>

        {/* Main Prompt Interface */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <Card
            className="p-10 backdrop-blur-xl"
            style={{
              background: isDark
                ? "rgba(30, 41, 59, 0.9)"
                : "rgba(255, 255, 255, 0.9)",
              borderWidth: "2px",
              borderColor: isDark
                ? "rgba(71, 85, 105, 0.3)"
                : "rgba(226, 232, 240, 0.5)",
              boxShadow: isDark
                ? "0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 40px rgba(99, 102, 241, 0.15)"
                : "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 40px rgba(99, 102, 241, 0.1)",
            }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <h2
                className="text-2xl font-bold"
                style={{
                  color: isDark ? "#f1f5f9" : "#0f172a",
                }}
              >
                Start Your Analysis
              </h2>
            </div>

            {/* Example Selector */}
            <div className="mb-6">
              <label
                className="block text-sm font-medium mb-3"
                style={{
                  color: isDark ? "#cbd5e1" : "#334155",
                }}
              >
                Choose an example or write your own prompt
              </label>
              <Select value={selectedExample} onValueChange={handleExampleSelect}>
                {({ value, onValueChange, open, setOpen }) => (
                  <>
                    <SelectTrigger
                      value={value}
                      placeholder="Select an example prompt..."
                      className="h-12"
                      onClick={() => setOpen(!open)}
                      style={{
                        background: isDark
                          ? "rgba(15, 23, 42, 0.5)"
                          : "rgba(248, 250, 252, 1)",
                        borderColor: isDark
                          ? "rgba(71, 85, 105, 0.5)"
                          : "#e2e8f0",
                        color: isDark ? "#f1f5f9" : "#0f172a",
                      }}
                    />
                    <SelectContent open={open}>
                      {Object.keys(examplePrompts).map((key) => (
                        <SelectItem
                          key={key}
                          value={key}
                          onSelect={(val) => {
                            onValueChange(val);
                            setOpen(false);
                          }}
                        >
                          {key}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </>
                )}
              </Select>
            </div>

            {/* Prompt Input */}
            <div className="mb-6">
              <label
                className="block text-sm font-medium mb-3"
                style={{
                  color: isDark ? "#cbd5e1" : "#334155",
                }}
              >
                Your Prompt
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your medical imaging analysis task in detail..."
                className="min-h-[200px] text-base resize-none"
                style={{
                  background: isDark
                    ? "rgba(15, 23, 42, 0.5)"
                    : "rgba(248, 250, 252, 1)",
                  borderColor: isDark
                    ? "rgba(71, 85, 105, 0.5)"
                    : "#e2e8f0",
                  color: isDark ? "#f1f5f9" : "#0f172a",
                }}
              />
            </div>

            {/* Submit Button */}
            <Button
              onClick={handleSubmit}
              disabled={!prompt.trim() || isProcessing}
              className="w-full h-14 text-lg font-semibold transition-all duration-300 flex items-center justify-center gap-3"
              style={{
                background: isProcessing
                  ? "rgba(99, 102, 241, 0.6)"
                  : "linear-gradient(to right, #4f46e5, #2563eb)",
                opacity: !prompt.trim() || isProcessing ? 0.6 : 1,
              }}
            >
              {isProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  Run Analysis
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </Button>
          </Card>
        </motion.div>

        {/* Info Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-12 text-center"
        >
          <p
            className="text-sm"
            style={{
              color: isDark ? "#94a3b8" : "#64748b",
            }}
          >
            Powered by 10 specialized AI agents • Supports CT, MRI, and tabular clinical data
          </p>
          <p
            className="text-xs mt-2"
            style={{
              color: isDark ? "#64748b" : "#94a3b8",
            }}
          >
            Open source framework by{" "}
            <a
              href="https://github.com/eltzanis/mAIstro"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              style={{
                color: isDark ? "#818cf8" : "#6366f1",
              }}
            >
              @eltzanis
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
