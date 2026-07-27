const express = require('express');
const router = express.Router();

const { authenticateToken, requireRole } = require('../middleware/auth');
const { uploadAttachment } = require('../middleware/upload');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicketStatus,
  reassignTicket
} = require('../controllers/ticketController');
const {
  addMessage,
  getMessages,
  disallowMessageModification
} = require('../controllers/messageController');

// Ticket CRUD & Actions
router.post('/', authenticateToken, uploadAttachment, createTicket);
router.get('/', authenticateToken, getTickets);
router.get('/:id', authenticateToken, getTicketById);
router.put('/:id/status', authenticateToken, updateTicketStatus);
router.put('/:id/reassign', authenticateToken, requireRole(['SPECIALIST', 'SUPERVISOR', 'ADMIN']), reassignTicket);

// Messages & Audit Trail
router.post('/:id/messages', authenticateToken, uploadAttachment, addMessage);
router.get('/:id/messages', authenticateToken, getMessages);

// Audit Immutability Protection
router.delete('/:id/messages/:messageId', authenticateToken, disallowMessageModification);
router.put('/:id/messages/:messageId', authenticateToken, disallowMessageModification);
router.delete('/:id/messages', authenticateToken, disallowMessageModification);

module.exports = router;
