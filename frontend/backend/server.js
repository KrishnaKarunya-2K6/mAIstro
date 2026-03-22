const express = require("express");
const cors = require("cors");

const maistroRoutes = require("./routes/maistro");

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use("/maistro", maistroRoutes);

app.get("/", (req, res) => {
  res.send("Node.js backend running.");
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Node backend running on http://localhost:${PORT}`));
