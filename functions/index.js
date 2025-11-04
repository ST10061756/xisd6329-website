const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

// Points per service tuned to reach ~100 points in ~2 months for a regular
const POINTS_MAP = {
  haircut: 40,
  styling: 25,
  beard_trim: 20,
  shave: 20,
  color: 45,
  wash: 10,
};

function getPointsForService(appointment) {
  const type = (appointment.serviceType || '').toLowerCase().replace(/\s+/g, '_');
  if (POINTS_MAP[type] != null) return POINTS_MAP[type];
  const price = Number(appointment.totalPrice || 0);
  if (price > 0) return Math.round(price * 1); // 1 point per currency unit as fallback
  return 0;
}

exports.onAppointmentCompleted = functions.firestore
  .document('appointments/{appointmentId}')
  .onWrite(async (change, context) => {
    const before = change.before.exists ? change.before.data() : null;
    const after = change.after.exists ? change.after.data() : null;
    if (!after) return null;

    const wasCompleted = before && before.status === 'completed';
    const isCompleted = after.status === 'completed';
    if (!isCompleted || wasCompleted) return null; // only on first transition to completed

    const { userId, serviceType } = after;
    if (!userId) return null;

    const points = getPointsForService(after);
    if (points <= 0) return null;

    const txId = `appointment_${context.params.appointmentId}`;
    const userRef = db.collection('users').doc(userId);
    const txRef = userRef.collection('loyaltyTransactions').doc(txId);

    return db.runTransaction(async (t) => {
      const txSnap = await t.get(txRef);
      if (txSnap.exists) return; // idempotent

      const userSnap = await t.get(userRef);
      const current = Number((userSnap.exists && userSnap.data().loyaltyPoints) || 0);
      const next = current + points;

      t.set(txRef, {
        type: 'service_completed',
        serviceType: serviceType || 'Service',
        points,
        appointmentId: context.params.appointmentId,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        description: `${serviceType || 'Service'} completed`
      });

      t.set(userRef, { loyaltyPoints: next, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    });
  });

