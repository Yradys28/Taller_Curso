import { create } from 'domain';
import pkg from 'express';
const { json } = pkg;
import pkg2 from 'mysql2/promise';
const pool = pkg2.createPool;
import { createServer } from './server/index.js';

// Levantamos el servidor en un puerto distinto para pruebas
const http = require('http');

const server = createServer();
const port = 9999;

server.listen(port, async () => {
  console.log(`Test server running on port ${port}`);
  
  // Esperar un poco para que la BD esté lista
  await new Promise(r => setTimeout(r, 2000));
  
  const base = `http://localhost:${port}/api`;
  
  // 1. Health check
  try {
    const fetch = require('node-fetch');
    const healthRes = await fetch(`${base}/health`);
    const healthData = await healthRes.json();
    console.log('Health:', healthData);
  } catch(e) {
    console.error('Health error:', e.message);
  }
  
  // 2. Listar usuarios (solo admin)
  try {
    const usersRes = await fetch(`${base}/usuarios`, { headers: { 'Authorization': 'Bearer fake' } });
    console.log('Usuarios status:', usersRes.status);
  } catch(e) {
    console.error('Usuarios error:', e.message);
  }
  
  // 3. Listar técnicos turno
  try {
    const tecnicosRes = await fetch(`${base}/usuarios/tecnicos`, { headers: { 'Authorization': 'Bearer fake' } });
    const tecnicosData = await tecnicosRes.json();
    console.log('Técnicos turno:', tecnicosData);
  } catch(e) {
    console.error('Técnicos error:', e.message);
  }
  
  server.close();
  console.log('Test finished');
});
