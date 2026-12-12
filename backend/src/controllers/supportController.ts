import { Request, Response } from 'express';
import crypto from 'crypto';
import pool from '../config/db.js';

const toUtcIso = (val: any) => {
  if (!val) return val;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string' && !val.endsWith('Z') && !val.includes('+')) {
    return `${val.replace(' ', 'T')}Z`;
  }
  return val;
};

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
    res.json({
      data: (rows || []).map((r: any) => ({
        ...r,
        created_at: toUtcIso(r.created_at),
        replied_at: toUtcIso(r.replied_at),
      })),
      error: null,
    });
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
      'SELECT id, type, name, phone, issue_type, message, admin_reply, replied_at, replied_by, reply_seen_by_user, created_at FROM support_requests WHERE phone = ? ORDER BY created_at DESC',
      [phone]
    );
    res.json({
      data: (rows || []).map((r: any) => ({
        ...r,
        created_at: toUtcIso(r.created_at),
        replied_at: toUtcIso(r.replied_at),
      })),
      error: null,
    });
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
    const msgId = crypto.randomUUID();
    await pool.query(
      `UPDATE support_requests SET admin_reply = ?, replied_at = NOW(), replied_by = ?, reply_seen_by_user = 0 WHERE id = ?`,
      [String(reply).trim(), replied_by || 'Admin', id]
    );
    await pool.query(
      `INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, message) VALUES (?, ?, 'admin', ?, ?)`,
      [msgId, id, replied_by || 'Admin', String(reply).trim()]
    );
    res.json({ success: true, error: null });
  } catch (error: any) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}

export async function getTicketMessages(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  try {
    const [rows]: any = await pool.query(
      'SELECT id, ticket_id, sender_role, sender_name, message, created_at FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC',
      [id]
    );
    res.json({
      data: (rows || []).map((r: any) => ({
        ...r,
        created_at: toUtcIso(r.created_at),
      })),
      error: null,
    });
  } catch (error: any) {
    res.status(500).json({ data: [], error: { message: error.message } });
  }
}

export async function addUserTicketMessage(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { message, sender_name } = req.body;
  if (!message || !String(message).trim()) {
    res.status(400).json({ success: false, error: { message: 'Message is required' } });
    return;
  }

  try {
    const msgId = crypto.randomUUID();
    await pool.query(
      `INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, message) VALUES (?, ?, 'user', ?, ?)`,
      [msgId, id, sender_name || 'User', String(message).trim()]
    );
    res.status(201).json({ success: true, error: null });
  } catch (error: any) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}

export async function editTicketMessage(req: Request, res: Response): Promise<void> {
  const { msgId } = req.params;
  const { message } = req.body;
  if (!message || !String(message).trim()) {
    res.status(400).json({ success: false, error: { message: 'Message is required' } });
    return;
  }

  try {
    await pool.query(
      `UPDATE support_messages SET message = ? WHERE id = ?`,
      [String(message).trim(), msgId]
    );
    res.json({ success: true, error: null });
  } catch (error: any) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}

export async function markSupportRepliesSeen(req: Request, res: Response): Promise<void> {
  const { phone } = req.body;
  if (!phone || !String(phone).trim()) {
    res.status(400).json({ success: false, error: { message: 'Phone is required' } });
    return;
  }
  try {
    await pool.query('UPDATE support_requests SET reply_seen_by_user = 1 WHERE phone = ?', [String(phone).trim()]);
    res.json({ success: true, error: null });
  } catch (error: any) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}

export async function deleteSupportRequest(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM support_messages WHERE ticket_id = ?', [id]);
    await pool.query('DELETE FROM support_requests WHERE id = ?', [id]);
    res.json({ success: true, error: null });
  } catch (error: any) {
    res.status(500).json({ success: false, error: { message: error.message } });
  }
}
