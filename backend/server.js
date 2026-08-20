import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prismaPkg from '@prisma/client';
const { PrismaClient } = prismaPkg;
import { authenticateToken } from './middleware/auth.js';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'Bu e-posta adresi zaten kayıtlı.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    res.json({ success: true, message: 'Kullanıcı başarıyla oluşturuldu!' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Kayıt olurken bir hata oluştu.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ success: false, error: 'E-posta veya şifre hatalı.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ success: false, error: 'E-posta veya şifre hatalı.' });
    }

    const token = jwt.sign(
      { userId: user.id, name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Giriş yapılırken bir hata oluştu.' });
  }
});

app.get('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Görevler getirilemedi.' });
  }
});

app.post('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const { title } = req.body;
    const newTask = await prisma.task.create({
      data: {
        title,
        userId: req.user.userId,
      },
    });
    res.json({ success: true, task: newTask });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Görev eklenemedi.' });
  }
});

app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updatedTask = await prisma.task.update({
      where: { id: Number(id) },
      data: { status },
    });

    res.json({ success: true, task: updatedTask });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Görev güncellenemedi.' });
  }
});

app.delete('/api/tasks/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.task.delete({
      where: { id: Number(id) },
    });

    res.json({ success: true, message: 'Görev silindi.' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Görev silinemedi.' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Task Manager Backend http://localhost:${PORT} adresinde hazır!`);
});