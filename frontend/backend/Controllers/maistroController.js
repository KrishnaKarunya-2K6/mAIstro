const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data");

exports.runMaistro = async (req, res) => {
  try {
    const pythonApi = "http://127.0.0.1:8000/run";

    const formData = new FormData();
    formData.append("prompt", req.body.prompt);

    if (req.file) {
      formData.append("file", fs.createReadStream(req.file.path));
    }

    const response = await axios.post(pythonApi, formData, {
      headers: formData.getHeaders(),
    });

    return res.json(response.data);

  } catch (error) {
    console.error("Python backend error:", error.message);
    return res.status(500).json({ error: "Failed to reach Python backend" });
  }
};
