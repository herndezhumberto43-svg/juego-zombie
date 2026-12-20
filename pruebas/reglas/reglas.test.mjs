// Pruebas de las reglas de Firestore: cada jugador solo ve y cambia lo suyo.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, serverTimestamp, runTransaction, Timestamp } from 'firebase/firestore';

let env;
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-ultimo-refugio', firestore: { rules: readFileSync('../../juego/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8089 } }); });
after(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const db = uid => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const register = (fs, uid, name, key = name.toLowerCase()) => runTransaction(fs, async tx => {
  tx.set(doc(fs, 'usernames', key), { uid });
  tx.set(doc(fs, 'users', uid), { name, key, created: serverTimestamp() });
});
const save = (fs, uid, n = 'save', extra = {}) => setDoc(doc(fs, 'users', uid, 'data', n), { rec: '{"x":1}', at: Date.now(), t: serverTimestamp(), ...extra });
const seed = async () => { await env.withSecurityRulesDisabled(async c => { const fs = c.firestore(); await setDoc(doc(fs, 'users', 'ana'), { name: 'Ana', key: 'ana', created: Timestamp.now() }); await setDoc(doc(fs, 'usernames', 'ana'), { uid: 'ana' }); await setDoc(doc(fs, 'users', 'ana', 'data', 'save'), { rec: '{}', at: 1, t: Timestamp.fromMillis(Date.now() - 60000) }); }); };

test('crear cuenta con nombre libre', async () => { await assertSucceeds(register(db('u1'), 'u1', 'Mateo')); });
test('sin sesión no se puede leer ni escribir nada', async () => {
  await seed(); const fs = db(null);
  await assertFails(getDoc(doc(fs, 'users', 'ana'))); await assertFails(getDoc(doc(fs, 'users', 'ana', 'data', 'save')));
  await assertFails(getDocs(collection(fs, 'users'))); await assertFails(getDocs(collection(fs, 'usernames')));
  await assertFails(setDoc(doc(fs, 'users', 'x'), { name: 'Xxx', key: 'xxx', created: serverTimestamp() }));
});
test('otro jugador no puede ver ni tocar tu partida', async () => {
  await seed(); const fs = db('beto');
  await assertFails(getDoc(doc(fs, 'users', 'ana'))); await assertFails(getDoc(doc(fs, 'users', 'ana', 'data', 'save')));
  await assertFails(save(fs, 'ana')); await assertFails(deleteDoc(doc(fs, 'users', 'ana', 'data', 'save')));
});
test('tú sí puedes leer, guardar y borrar lo tuyo', async () => {
  await seed(); const fs = db('ana');
  await assertSucceeds(getDoc(doc(fs, 'users', 'ana', 'data', 'save'))); await assertSucceeds(save(fs, 'ana'));
  await assertSucceeds(save(fs, 'ana', 'backup')); await assertSucceeds(deleteDoc(doc(fs, 'users', 'ana', 'data', 'backup')));
});
test('no se puede robar un nombre ocupado', async () => { await seed(); await assertFails(register(db('beto'), 'beto', 'Ana')); });
test('una cuenta no puede acaparar varios nombres', async () => {
  const fs = db('u1'); await assertSucceeds(register(fs, 'u1', 'Mateo'));
  await assertFails(setDoc(doc(fs, 'usernames', 'otro_nombre'), { uid: 'u1' }));
  await assertFails(setDoc(doc(fs, 'users', 'u1'), { name: 'Otro', key: 'otro', created: serverTimestamp() }));
});
test('nadie puede apartar un nombre a nombre de otro', async () => { await assertFails(setDoc(doc(db('u1'), 'usernames', 'pepe'), { uid: 'u2' })); });
test('datos con forma incorrecta o muy grandes se rechazan', async () => {
  await seed(); const fs = db('ana');
  await assertFails(save(fs, 'ana', 'save', { hack: true }));
  await assertFails(save(fs, 'ana', 'save', { rec: 5 }));
  await assertFails(save(fs, 'ana', 'save', { rec: 'x'.repeat(900001) }));
  await assertFails(save(fs, 'ana', 'otra_cosa'));
  await assertFails(setDoc(doc(fs, 'users', 'ana', 'data', 'save'), { rec: '{}', at: 1, t: Timestamp.fromMillis(0) }));
});
test('no más de una escritura por segundo', async () => {
  const fs = db('u1'); await register(fs, 'u1', 'Mateo');
  await assertSucceeds(save(fs, 'u1')); await assertFails(save(fs, 'u1'));
  await new Promise(r => setTimeout(r, 1300)); await assertSucceeds(save(fs, 'u1'));
});
test('colecciones desconocidas están cerradas', async () => { await assertFails(setDoc(doc(db('u1'), 'cosas', 'a'), { a: 1 })); await assertFails(getDoc(doc(db('u1'), 'cosas', 'a'))); });
test('borrar la cuenta (nombre y perfil)', async () => {
  const fs = db('u1'); await register(fs, 'u1', 'Mateo');
  await assertSucceeds(deleteDoc(doc(fs, 'usernames', 'mateo'))); await assertSucceeds(deleteDoc(doc(fs, 'users', 'u1')));
});
