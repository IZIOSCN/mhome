const http = require('http');
const fs = require('fs');
const path = require('path');

// 服务器配置
const PORT = 3000;
const HOST = 'localhost';
const DATA_FILE = path.join(__dirname, 'liuyan.json');

// 确保数据文件存在
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  console.log('创建了空的留言数据文件');
}

// 读取留言数据
function readMessages() {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('读取留言数据失败:', error);
    return [];
  }
}

// 保存留言数据
function saveMessage(newMessage) {
  try {
    const messages = readMessages();
    messages.push(newMessage);
    fs.writeFileSync(DATA_FILE, JSON.stringify(messages, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('保存留言失败:', error);
    return false;
  }
}

// 创建服务器
const server = http.createServer((req, res) => {
  // 处理保存留言的POST请求
  if (req.url === '/save-message' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const newMessage = JSON.parse(body);
        if (saveMessage(newMessage)) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, message: '留言保存成功' }));
        } else {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: '留言保存失败' }));
        }
      } catch (error) {
        console.error('解析留言数据失败:', error);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: '无效的留言数据' }));
      }
    });
    return;
  }

  // 处理根路径请求，返回index.html
  if (req.url === '/' && req.method === 'GET') {
    const filePath = path.join(__dirname, 'index.html');
    fs.readFile(filePath, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('服务器错误');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
    return;
  }

  // 处理liuyan.json请求
  if (req.url === '/liuyan.json' && req.method === 'GET') {
    fs.readFile(DATA_FILE, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('服务器错误');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(data);
    });
    return;
  }

  // 处理其他静态文件请求
  let filePath = path.join(__dirname, req.url);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    // 根据文件扩展名设置Content-Type
    const ext = path.extname(filePath);
    let contentType = 'text/plain';
    if (ext === '.html') contentType = 'text/html';
    else if (ext === '.css') contentType = 'text/css';
    else if (ext === '.js') contentType = 'application/javascript';
    else if (ext === '.json') contentType = 'application/json';
    else if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.gif') contentType = 'image/' + ext.substring(1);
    else if (ext === '.svg') contentType = 'image/svg+xml';

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('服务器错误');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
  } else {
    // 404 页面不存在
    res.writeHead(404);
    res.end('页面不存在');
  }
});

// 启动服务器
server.listen(PORT, HOST, () => {
  console.log(`服务器运行在 http://${HOST}:${PORT}`);
  console.log(`请在浏览器中访问 http://${HOST}:${PORT} 查看网站`);
});

// 处理服务器关闭事件
process.on('SIGINT', () => {
  console.log('服务器正在关闭...');
  server.close(() => {
    console.log('服务器已关闭');
    process.exit(0);
  });
});