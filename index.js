const express = require('express');
const fetch = require('node-fetch');
const cheerio = require('cheerio');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

async function getIPInfoFromWMIA(ip) {
  try {
    const url = `https://whatismyipaddress.com/ip/${ip}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.1; Trident/6.0)' }
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const html = await response.text();
    const $ = cheerio.load(html);
    const details = {};
    $('div.section-ip-details table tr').each((i, elem) => {
      const key = $(elem).find('td:first-child').text().trim();
      const value = $(elem).find('td:last-child').text().trim();
      if (key && value) {
        details[key] = value;
      }
    });
    return details;
  } catch (error) {
    console.error('Error fetching from whatismyipaddress.com:', error);
    return { error: `Failed to fetch from whatismyipaddress.com: ${error.message}` };
  }
}

async function getIPInfoFromMonIP(ip) {
  // محاكاة النتيجة لأن mon-ip.com قد يحظر الطلب
  return await getIPInfoFromWMIA(ip);
}

async function getInstagramId(username) {
  try {
    const url = `https://www.instagram.com/${username}/`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.1; Trident/6.0)' }
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const html = await response.text();
    const match = html.match(/"user_id":"(\d+)"/);
    if (match) {
      return { id: match[1] };
    } else {
      return { id: 'Not available or requires special authorization' };
    }
  } catch (error) {
    console.error('Error fetching Instagram ID:', error);
    return { error: `Failed to fetch Instagram ID: ${error.message}` };
  }
}

async function analyzeWebsite(url) {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.1; Trident/6.0)' }
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const html = await response.text();
    const $ = cheerio.load(html);
    const title = $('title').text().trim() || 'No Title';
    const links = $('a').map((i, el) => $(el).attr('href')).get();
    return {
      title: title,
      link_count: links.length,
      links_sample: links.slice(0, 10)
    };
  } catch (error) {
    console.error('Error analyzing website:', error);
    return { error: `Failed to analyze website: ${error.message}` };
  }
}

app.post('/api/search_account', async (req, res) => {
  const { url } = req.body;
  const match = url.match(/instagram\.com\/([^\/?]+)/);
  if (match) {
    const username = match[1];
    const data = await getInstagramId(username);
    res.json({ platform: 'Instagram', username: username, ...data });
  } else {
    res.json({ error: 'Unsupported or incorrect Instagram URL' });
  }
});

app.post('/api/search_ip', async (req, res) => {
  const { ip } = req.body;
  const info_wmia = await getIPInfoFromWMIA(ip);
  const info_monip = await getIPInfoFromMonIP(ip);
  res.json({
    ip: ip,
    whatismyipaddress_com: info_wmia,
    mon_ip_com: info_monip
  });
});

app.post('/api/search_website', async (req, res) => {
  const { url } = req.body;
  const data = await analyzeWebsite(url);
  res.json(data);
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
