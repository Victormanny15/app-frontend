require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("FATAL ERROR: MONGO_URI no está definido en el archivo .env.");
  process.exit(1);
}

// Connect to MongoDB Atlas
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Conectado a MongoDB Atlas exitosamente'))
  .catch(err => console.error('❌ Error conectando a MongoDB Atlas:', err));

// Mongoose Schema & Model
const authenticatorSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  service: { type: String, required: true },
  account: { type: String, required: true },
  secret: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['Pendiente', 'Activo', 'Revocado'], default: 'Pendiente' }
});

const Authenticator = mongoose.model('Authenticator', authenticatorSchema);

// API Routes
app.get('/api/authenticators', async (req, res) => {
  try {
    const records = await Authenticator.find().sort({ createdAt: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/authenticators', async (req, res) => {
  try {
    const newAuth = new Authenticator(req.body);
    const saved = await newAuth.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/authenticators/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Authenticator.findOneAndUpdate(
      { id: req.params.id },
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Not found' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/authenticators/:id', async (req, res) => {
  try {
    const deleted = await Authenticator.findOneAndDelete({ id: req.params.id });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});
