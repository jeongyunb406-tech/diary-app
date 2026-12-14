const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const Diary = require('../models/Diary');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// MongoDB 연결 캐싱 (Vercel 서버리스 환경 대비)
let isConnected = false;

async function connectDB() {
  if (isConnected || mongoose.connection.readyState === 1) {
    isConnected = true;
    return;
  }
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI 환경변수가 설정되지 않았습니다.');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  isConnected = true;
}

app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'DB 연결 실패', error: err.message });
  }
});

// 1. 일기 리스트 조회 (Read)
app.get('/api/diaries', async (req, res) => {
  try {
    const diaries = await Diary.find().sort({ createdAt: -1 });
    res.json(diaries);
  } catch (err) {
    res.status(500).json({ message: '일기 목록 조회 실패', error: err.message });
  }
});

// 2. 일기 쓰기 (Create)
app.post('/api/diaries', async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: '제목과 내용을 모두 입력해 주세요.' });
    }
    const created = await Diary.create({ title, content });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ message: '일기 작성 실패', error: err.message });
  }
});

// 3. 일기 수정하기 (Update)
app.put('/api/diaries/:id', async (req, res) => {
  try {
    const { title, content } = req.body;
    const updated = await Diary.findByIdAndUpdate(
      req.params.id,
      { title, content },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: '해당 일기를 찾을 수 없습니다.' });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: '일기 수정 실패', error: err.message });
  }
});

// 4. 일기 삭제하기 (Delete)
app.delete('/api/diaries/:id', async (req, res) => {
  try {
    const deleted = await Diary.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: '해당 일기를 찾을 수 없습니다.' });
    }
    res.json({ message: '삭제 완료', id: deleted._id });
  } catch (err) {
    res.status(500).json({ message: '일기 삭제 실패', error: err.message });
  }
});

// 로컬 실행 시 서버 리슨 (Vercel 환경에서는 export된 app 사용)
if (require.main === module) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`서버 실행 중: http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('초기 DB 연결 오류:', err.message);
    });
}

module.exports = app;