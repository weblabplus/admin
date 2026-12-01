/** @type {import('next').NextConfig} */
const apiUrl =
  (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '') ||
  'http://localhost:3001/api';

module.exports = {
  env: { NEXT_PUBLIC_API_URL: apiUrl },
};
