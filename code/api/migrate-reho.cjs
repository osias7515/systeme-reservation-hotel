/**
 * Migration ReHo : renomme la marque, les comptes et les références sans
 * toucher aux réservations ni aux clients existants.
 * Usage : node migrate-reho.cjs
 */
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'hotel.sqlite');
const backup = path.join(__dirname, 'data', `hotel.backup-${Date.now()}.sqlite`);
fs.copyFileSync(dbPath, backup);
console.log('Sauvegarde :', path.basename(backup));

const db = new Database(dbPath);

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`;

const GALLERIES = {
  '101': ['photo-1582719508461-905c673771fd', 'photo-1571003123894-1f0594d2b5d9', 'photo-1506929562872-bb421503ef21'],
  '102': ['photo-1611892440504-42a792e24d32', 'photo-1517840901100-8179e982acb7', 'photo-1571896349842-33c89424de2d'],
  '103': ['photo-1590490360182-c33d57733427', 'photo-1582719478250-c89cae4dc85b', 'photo-1522771739844-6a9f6d5f14af'],
  '104': ['photo-1566665797739-1674de7a421a', 'photo-1590381105924-c72589b9ef3f', 'photo-1540518614846-7eded433c457'],
  '201': ['photo-1578683010236-d716f9a3f461', 'photo-1591088398332-8a7791972843', 'photo-1493809842364-78817add7ffb'],
  '202': ['photo-1595576508898-0ad5c879a061', 'photo-1505693416388-ac5ce068fe85', 'photo-1554995207-c18c203602cb'],
  '203': ['photo-1560448204-e02f11c3d0e2', 'photo-1522708323590-d24dbb6b0267', 'photo-1600607687939-ce8a6c25118c'],
  '204': ['photo-1560185007-cde436f6a4d0', 'photo-1616594039964-ae9021a400a0', 'photo-1616486338812-3dadae4b4ace'],
  '301': ['photo-1551882547-ff40c63fe5fa', 'photo-1540202404-a2f29016b523', 'photo-1600566753086-00f18fb6b3ea'],
  '302': ['photo-1564501049412-61c2a3083791', 'photo-1572331165267-854da2b10ccc', 'photo-1484154218962-a197022b5858'],
  '303': ['photo-1560200353-ce0a76b1d438', 'photo-1576013551627-0cc20b96c2a7', 'photo-1502672260266-1c1ef2d93688'],
  '304': ['photo-1567767292278-a4f21aa2d36e', 'photo-1561501900-3701fa6a0864', 'photo-1533105079780-92b9be482077'],
};

const CATEGORY_IMAGE = {
  ocean: photo('photo-1519046904884-53103b34b206'),
  jardin: photo('photo-1598928506311-c55ded91a20c'),
  villa: photo('photo-1542314831-068cd1dbfeeb'),
};

const DESC = {
  ocean:
    'Une chambre claire ouverte sur l’horizon : lit bas, lin lavé, terrasse privative et le bruit des vagues pour seul réveil. La salle de bain en pierre claire prolonge la lumière du matin. À quelques minutes du centre de Cotonou, mais déjà ailleurs.',
  jardin:
    'Un salon, une méridienne et une terrasse qui s’enfonce dans les palmiers. Les suites Jardin sont des appartements de plain-pied, pensés pour les séjours qui prennent leur temps, entre le chant des oiseaux et la brise du soir.',
  villa:
    'Une maison dans la maison : deux ou trois chambres, un salon ouvert, une piscine privée et un accès direct au jardin. Idéale pour les familles et les longues parenthèses, avec un majordome discret et une cuisine à demeure.',
};

const AMENITIES = (slug) => [
  slug === 'ocean' ? 'Vue océan' : 'Vue jardin',
  'Climatisation',
  'Wi-Fi fibre',
  'Coffre-fort',
  'Produits de bain',
  'Service en chambre',
  ...(slug === 'villa' ? ['Piscine privée', 'Majordome'] : []),
];

db.exec('BEGIN');
try {
  // Comptes : e-mails et identités ReHo, mots de passe inchangés.
  db.prepare("UPDATE users SET email='admin@reho.bj', firstName='Awa', lastName='Houngbédji' WHERE role='admin'").run();
  db.prepare("UPDATE users SET email='reception@reho.bj', firstName='Noé', lastName='Dossou' WHERE role='receptionist'").run();

  // Catégories : noms, visuels et descriptions.
  const cats = db.prepare('SELECT id, slug FROM room_categories').all();
  for (const cat of cats) {
    const name =
      cat.slug === 'ocean' ? 'Chambres Océan' : cat.slug === 'jardin' ? 'Suites Jardin' : 'Villas ReHo';
    db.prepare('UPDATE room_categories SET name=?, image=?, description=? WHERE id=?').run(
      name,
      CATEGORY_IMAGE[cat.slug],
      DESC[cat.slug],
      cat.id,
    );
  }

  // Chambres : noms, galeries propres, descriptions et équipements.
  const rooms = db.prepare('SELECT id, number, name, categoryId FROM rooms').all();
  for (const room of rooms) {
    const cat = cats.find((c) => c.id === room.categoryId);
    const slug = cat ? cat.slug : 'ocean';
    const name = room.name.replace(/Alizé/g, 'ReHo');
    const gallery = GALLERIES[room.number];
    const photos = gallery ? JSON.stringify(gallery.map(photo)) : null;
    db.prepare(
      'UPDATE rooms SET name=?, description=?, amenities=?, photos=COALESCE(?, photos) WHERE id=?',
    ).run(name, DESC[slug], JSON.stringify(AMENITIES(slug)), photos, room.id);
  }

  // Références : ALZ- → RHO- sans changer les réservations.
  db.prepare("UPDATE bookings SET reference = 'RHO-' || substr(reference, 5) WHERE reference LIKE 'ALZ-%'").run();

  db.exec('COMMIT');
  console.log('Migration terminée.');
} catch (error) {
  db.exec('ROLLBACK');
  console.error('Migration annulée :', error);
  process.exitCode = 1;
} finally {
  db.close();
}
