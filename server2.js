const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());

const GNEWS_KEY = '3026ff55ff016c36a110caf563c99a74';

const UZ_RSS = [
  'https://api.rss2json.com/v1/api.json?rss_url=https://kun.uz/rss',
  'https://api.rss2json.com/v1/api.json?rss_url=https://daryo.uz/feed',
  'https://api.rss2json.com/v1/api.json?rss_url=https://gazeta.uz/oz/rss/',
];

async function uzYangiliklari(qidiruv) {
  try {
    const natijalar = await Promise.all(UZ_RSS.map(url => axios.get(url).catch(() => null)));
    let maqolalar = [];
    natijalar.forEach((javob, i) => {
      if (!javob || !javob.data || !javob.data.items) return;
      const manba = ['Kun.uz', 'Daryo.uz', 'Gazeta.uz'][i];
      javob.data.items.forEach(item => {
        maqolalar.push({
          title: item.title || '',
          description: item.description ? item.description.replace(/<[^>]+>/g, '').slice(0, 200) : '',
          url: item.link || '',
          image: item.enclosure?.link || item.thumbnail || null,
          source: { name: manba },
        });
      });
    });
    if (qidiruv) {
      const q = qidiruv.toLowerCase();
      maqolalar = maqolalar.filter(m =>
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    }
    return maqolalar.slice(0, 20);
  } catch(e) {
    return [];
  }
}

app.get('/yangiliklar', async (req, res) => {
  const { kategoriya, qidiruv, til } = req.query;
  const lang = til || 'uz';

  try {
    if (lang === 'uz') {
      const maqolalar = await uzYangiliklari(qidiruv);
      res.json({ articles: maqolalar });
      return;
    }

    let url = '';
    if (qidiruv) {
      url = `https://gnews.io/api/v4/search?q=${qidiruv}&lang=${lang}&max=10&apikey=${GNEWS_KEY}`;
    } else if (kategoriya) {
      url = `https://gnews.io/api/v4/top-headlines?topic=${kategoriya}&lang=${lang}&max=10&apikey=${GNEWS_KEY}`;
    } else {
      url = `https://gnews.io/api/v4/top-headlines?lang=${lang}&max=10&apikey=${GNEWS_KEY}`;
    }

    const javob = await axios.get(url);
    res.json(javob.data);
  } catch(e) {
    res.status(500).json({ xato: 'Xatolik yuz berdi' });
  }
});

app.listen(3000, () => {
  console.log('Server ishlamoqda: http://localhost:3000');
});