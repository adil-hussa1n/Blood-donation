import { Request, Response } from 'express';
import crypto from 'crypto';
import pool from '../config/db.js';

export async function submitSupportRequest(req: Request, res: Response): Promise<void> {
  const { type, name, phone, issue_type, message } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO support_requests (id, type, name, phone, issue_type, message) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, type || 'support', name, phone, issue_type || null, message]
    );

    res.status(201).json({ success: true, error: null });
  } catch (error: any) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}

export async function getSupportRequests(req: Request, res: Response): Promise<void> {
  try {
    const [rows]: any = await pool.query(
      'SELECT id, type, name, phone, issue_type, message, admin_reply, replied_at, replied_by, created_at FROM support_requests ORDER BY created_at DESC'
    );
    res.json({ data: rows, error: null });
  } catch (error: any) {
    res.status(500).json({ data: [], error: { message: error.message } });
  }
}

export async function getMySupportRequests(req: Request, res: Response): Promise<void> {
  const phone = String(req.query.phone || '').trim();
  if (!phone) {
    res.status(400).json({ data: [], error: { message: 'Phone number is required' } });
    return;
  }

  try {
    const [rows]: any = await pool.query(
      'SELECT id, type, name, phone, issue_type, message, admin_reply, replied_at, replied_by, created_at FROM support_requests WHERE phone = ? ORDER BY created_at DESC',
      [phone]
    );
    res.json({ data: rows, error: null });
  } catch (error: any) {
    res.status(500).json({ data: [], error: { message: error.message } });
  }
}

export async function replySupportRequest(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { reply, replied_by } = req.body;

  if (!reply || !String(reply).trim()) {
    res.status(400).json({ success: false, error: { message: 'Reply message is required' } });
    return;
  }

  try {
    await pool.query(
      `UPDATE support_requests SET admin_reply = ?, replied_at = NOW(), replied_by = ? WHERE id = ?`,
      [String(reply).trim(), replied_by || 'Admin', id]
    );
    res.json({ success: true, error: null });
  } catch (error: any) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}
