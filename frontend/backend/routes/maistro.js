const express = require("express");
const multer = require("multer");
const { runMaistro } = require("../controllers/maistroController");

const router = express.Router();
const upload = multer({ dest: "uploads/" });

router.post("/run", upload.single("file"), runMaistro);

module.exports = router;
