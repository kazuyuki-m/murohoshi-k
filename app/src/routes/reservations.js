const express = require('express');
const router = express.Router();
const Reservation = require('../models/reservation');
const { validateReservationData, validateStatus } = require('../utils/validation');

// Get all reservations
router.get('/', async (req, res) => {
  try {
    const reservations = await Reservation.getAll();
    res.json(reservations);
  } catch (error) {
    console.error('Error fetching reservations:', error);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

// Get reservation by ID
router.get('/:id', async (req, res) => {
  try {
    const reservation = await Reservation.getById(req.params.id);

    if (!reservation) {
      return res.status(404).json({ error: '予約が見つかりません' });
    }

    res.json(reservation);
  } catch (error) {
    console.error('Error fetching reservation:', error);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

// Create new reservation
router.post('/', async (req, res) => {
  try {
    const validation = validateReservationData(req.body);

    if (!validation.isValid) {
      return res.status(400).json({
        error: 'バリデーションエラー',
        details: validation.errors
      });
    }

    const reservation = await Reservation.create(req.body);
    res.status(201).json(reservation);
  } catch (error) {
    console.error('Error creating reservation:', error);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

// Update reservation
router.put('/:id', async (req, res) => {
  try {
    const existingReservation = await Reservation.getById(req.params.id);

    if (!existingReservation) {
      return res.status(404).json({ error: '予約が見つかりません' });
    }

    // Status update validation
    if (req.body.status) {
      if (!validateStatus(req.body.status)) {
        return res.status(400).json({
          error: '無効なステータスです。有効な値: pending, confirmed, cancelled'
        });
      }
    }

    // Validate other fields if present
    if (Object.keys(req.body).length > 1 || !req.body.status) {
      const validation = validateReservationData({
        ...existingReservation,
        ...req.body
      });

      if (!validation.isValid) {
        return res.status(400).json({
          error: 'バリデーションエラー',
          details: validation.errors
        });
      }
    }

    const updatedReservation = await Reservation.update(req.params.id, req.body);
    res.json(updatedReservation);
  } catch (error) {
    console.error('Error updating reservation:', error);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

// Delete reservation
router.delete('/:id', async (req, res) => {
  try {
    const existingReservation = await Reservation.getById(req.params.id);

    if (!existingReservation) {
      return res.status(404).json({ error: '予約が見つかりません' });
    }

    await Reservation.delete(req.params.id);

    res.status(200).json({ message: '予約を削除しました' });
  } catch (error) {
    console.error('Error deleting reservation:', error);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

module.exports = router;
