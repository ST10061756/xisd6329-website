// Firebase initialization (modular SDK via CDN)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-analytics.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, getDoc, updateDoc, doc, query, orderBy, serverTimestamp, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js";

const firebaseConfig = {
  apiKey: "AIzaSyAWCLjRCH7Srl6x6l7lgszpR-lZI11sHxs",
  authDomain: "duzabarbershop-d8428.firebaseapp.com",
  projectId: "duzabarbershop-d8428",
  storageBucket: "duzabarbershop-d8428.firebasestorage.app",
  messagingSenderId: "624237157047",
  appId: "1:624237157047:web:37354047647145e28c8b32",
  measurementId: "G-GP19C54X46"
};

export const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);
export const auth = getAuth(app);
// Ensure sessions persist across tabs and reloads
setPersistence(auth, browserLocalPersistence).catch(()=>{});
export const db = getFirestore(app);
export const storage = getStorage(app);
const functionsApp = getFunctions(app);

// Auth helpers
export function onAuth(callback){ return onAuthStateChanged(auth, callback); }
export async function login(email, password){ return await signInWithEmailAndPassword(auth, email, password); }
export async function register(email, password){ 
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  // Create user profile in Firestore
  await createUserProfile(email, { loyaltyPoints: 0 });
  return userCredential;
}
export async function logout(){ return await signOut(auth); }
export async function resetPassword(email){ return await sendPasswordResetEmail(auth, email); }

// Firestore helpers
export async function saveBooking(booking){
  const doc = await addDoc(collection(db, 'bookings'), { ...booking, createdAt: serverTimestamp() });
  return doc.id;
}
export async function getBookings(){
  const q = query(collection(db, 'bookings'), orderBy('createdAt','desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({ id:d.id, ...d.data() }));
}
export async function saveAnnouncement(ann){
  const doc = await addDoc(collection(db, 'announcements'), { ...ann, createdAt: serverTimestamp() });
  return doc.id;
}
export async function getAnnouncements(){
  const q = query(collection(db, 'announcements'), orderBy('createdAt','desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({ id:d.id, ...d.data() }));
}

// Announcements/newsletter subscriptions
export async function saveSubscriber(sub){
  const docRef = await addDoc(collection(db, 'subscribers'), { ...sub, createdAt: serverTimestamp() });
  return docRef.id;
}

// User profile helpers
export async function getUserProfile(userEmail){
  const q = query(collection(db, 'users'), where('email', '==', userEmail));
  const snap = await getDocs(q);
  if(snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
}

export async function createUserProfile(userEmail, userData = {}){
  const profile = await getUserProfile(userEmail);
  if(profile) return profile.id;
  const doc = await addDoc(collection(db, 'users'), {
    email: userEmail,
    loyaltyPoints: 0,
    createdAt: serverTimestamp(),
    ...userData
  });
  return doc.id;
}

export async function updateUserProfile(userEmail, updates){
  const profile = await getUserProfile(userEmail);
  if(!profile) {
    await createUserProfile(userEmail);
    const newProfile = await getUserProfile(userEmail);
    if(newProfile) await updateDoc(doc(db, 'users', newProfile.id), { ...updates, updatedAt: serverTimestamp() });
    return;
  }
  await updateDoc(doc(db, 'users', profile.id), { ...updates, updatedAt: serverTimestamp() });
}

export async function addLoyaltyPoints(userEmail, points){
  const profile = await getUserProfile(userEmail);
  if(!profile) {
    await createUserProfile(userEmail, { loyaltyPoints: points });
    return;
  }
  const currentPoints = profile.loyaltyPoints || 0;
  await updateDoc(doc(db, 'users', profile.id), {
    loyaltyPoints: currentPoints + points,
    updatedAt: serverTimestamp()
  });
}

export async function addLoyaltyHistory(userEmail, entry){
  const docRef = await addDoc(collection(db, 'loyaltyHistory'), { userEmail, ...entry, createdAt: serverTimestamp() });
  return docRef.id;
}

export async function getLoyaltyHistory(userEmail){
  const q = query(collection(db, 'loyaltyHistory'), where('userEmail','==',userEmail), orderBy('createdAt','desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({ id:d.id, ...d.data() }));
}

export async function updateBookingStatus(bookingId, status, awardedPoints = false){
  const bookingRef = doc(db, 'bookings', bookingId);
  const bookingDoc = await getDoc(bookingRef);
  if(!bookingDoc.exists()) throw new Error('Booking not found');
  
  const updates = { 
    status: status,
    updatedAt: serverTimestamp()
  };
  
  if(status === 'completed' && awardedPoints && !bookingDoc.data().pointsAwarded) {
    const bookingData = bookingDoc.data();
    const points = Math.floor((bookingData.total || 0) / 10); // 1 point per R10 spent
    if(points > 0 && bookingData.userEmail) {
      await addLoyaltyPoints(bookingData.userEmail, points);
      await addLoyaltyHistory(bookingData.userEmail, { points, source: 'service_completed', bookingId });
      updates.pointsAwarded = points;
      updates.pointsAwardedAt = serverTimestamp();
    }
  }
  
  await updateDoc(bookingRef, updates);
}

export async function getBookingsByUser(userEmail){
  const q = query(collection(db, 'bookings'), where('userEmail','==',userEmail), orderBy('createdAt','desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({ id:d.id, ...d.data() }));
}

export function subscribeBookingsByUser(userEmail, callback){
  const qy = query(collection(db, 'bookings'), where('userEmail','==',userEmail), orderBy('createdAt','desc'));
  return onSnapshot(qy, (snap)=>{
    const list = snap.docs.map(d=>({ id:d.id, ...d.data() }));
    callback(list);
  });
}

// Callable to send announcement emails via Cloud Functions
export async function emailAnnouncement(payload){
  const fn = httpsCallable(functionsApp, 'sendAnnouncementEmails');
  const res = await fn(payload);
  return res.data;
}
