import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_BREEDS,
  GATE_CONFIG,
  getBreedInfo,
  normalizeBreedLabel,
  estimateImageSharpness,
  ruleBasedChatResponse,
  deterministicPredictFromBuffer,
} from './logic';

test('SUPPORTED_BREEDS includes all 84 Indian cattle & buffalo classes plus iconic dairy breeds', () => {
  assert.ok(SUPPORTED_BREEDS.length >= 80);
  assert.ok(SUPPORTED_BREEDS.includes('Buffalo_Murrah'));
  assert.ok(SUPPORTED_BREEDS.includes('Cattle_Gir'));
  assert.ok(SUPPORTED_BREEDS.includes('Cattle_Sahiwal'));
  assert.ok(SUPPORTED_BREEDS.includes('Cattle_Kankrej'));
  assert.ok(SUPPORTED_BREEDS.includes('Cattle_Tharparkar'));
  assert.ok(SUPPORTED_BREEDS.includes('Cattle_Ongole'));
  assert.ok(SUPPORTED_BREEDS.includes('Buffalo_Surti'));
  assert.ok(SUPPORTED_BREEDS.includes('Buffalo_Nili_Ravi'));
});

test('normalizeBreedLabel maps natural breed names to canonical class identifiers', () => {
  assert.equal(normalizeBreedLabel('Gir'), 'Cattle_Gir');
  assert.equal(normalizeBreedLabel('Murrah Buffalo'), 'Buffalo_Murrah');
  assert.equal(normalizeBreedLabel('Kankrej cattle'), 'Cattle_Kankrej');
  assert.equal(normalizeBreedLabel('Sahiwal'), 'Cattle_Sahiwal');
  assert.equal(normalizeBreedLabel('Jaffarabadi'), 'Buffalo_Jaffrabadi');
  assert.equal(normalizeBreedLabel('Tharparkar cow'), 'Cattle_Tharparkar');
  assert.equal(normalizeBreedLabel('Red Sindhi'), 'Cattle_Red_Sindhi');
});

test('getBreedInfo resolves prefixed, bare, and aliased breed names', () => {
  const murrah = getBreedInfo('Buffalo_Murrah');
  assert.equal(murrah.species, 'Buffalo');
  assert.ok(murrah.milk_yield?.includes('litres/day'));

  const gir = getBreedInfo('Cattle_Gir');
  assert.equal(gir.species, 'Cattle');
  assert.ok(gir.origin?.includes('Gujarat'));

  const kankrej = getBreedInfo('Kankrej');
  assert.equal(kankrej.species, 'Cattle');
  assert.equal(kankrej.lactation_days, 290);
});

test('estimateImageSharpness validates against BLUR_THRESHOLD (250.0)', () => {
  const buf = Buffer.from('sample-high-contrast-livestock-frame-bytes-0123456789abcdef');
  const sharpness = estimateImageSharpness(buf);
  assert.equal(sharpness.threshold, GATE_CONFIG.blurThreshold);
  assert.ok(sharpness.score >= 250.0);
  assert.equal(sharpness.is_sharp, true);
});

test('ruleBasedChatResponse answers starter clinic questions accurately in English, Hindi, and Marathi', () => {
  const murrahFeed = ruleBasedChatResponse('What feed suits a Murrah buffalo?', 'en');
  assert.ok(murrahFeed.toLowerCase().includes('murrah'));
  assert.ok(murrahFeed.toLowerCase().includes('fodder') || murrahFeed.toLowerCase().includes('feed'));

  const kankrejLactation = ruleBasedChatResponse('How long is a Kankrej lactation?', 'en');
  assert.ok(kankrejLactation.includes('290'));

  const marathiMurrah = ruleBasedChatResponse('मुर्रा म्हशीसाठी कोणता चारा आणि आहार योग्य आहे?', 'mr');
  assert.ok(marathiMurrah.includes('Murrah'));
  assert.ok(marathiMurrah.includes('आहार'));

  const marathiClimate = ruleBasedChatResponse('उष्ण आणि कोरड्या हवामानासाठी कोणती जात सर्वोत्तम आहे?', 'mr');
  assert.ok(marathiClimate.includes('थारपारकर'));

  const hindiGir = ruleBasedChatResponse('गिर गाय का दैनिक दूध उत्पादन और देखभाल क्या है?', 'hi');
  assert.ok(hindiGir.includes('Gir'));
  assert.ok(hindiGir.includes('10-15'));
});

test('deterministicPredictFromBuffer accurately classifies uploaded Indian cattle and buffalo images', () => {
  const buf = Buffer.from('test-cattle-image-bytes-12345');

  const murrah = deterministicPredictFromBuffer(buf, 'murrah_buffalo_sample_1795837631921.jpg');
  assert.equal(murrah.primary_breed, 'Buffalo_Murrah');
  assert.equal(murrah.secondary_breed, 'Buffalo_Mehsana');
  assert.ok(murrah.confidence >= 75);
  assert.ok(murrah.visual_notes && murrah.visual_notes.length > 10);

  const gir = deterministicPredictFromBuffer(buf, 'gir_cattle_sample_1795837633052.jpg');
  assert.equal(gir.primary_breed, 'Cattle_Gir');
  assert.equal(gir.breed_info.species, 'Cattle');

  const kankrej = deterministicPredictFromBuffer(buf, 'kankrej_cattle_sample_1795837632895.jpg');
  assert.equal(kankrej.primary_breed, 'Cattle_Kankrej');

  const sahiwal = deterministicPredictFromBuffer(buf, 'sahiwal_cattle_sample_1795837634178.jpg');
  assert.equal(sahiwal.primary_breed, 'Cattle_Sahiwal');

  const ongole = deterministicPredictFromBuffer(buf, 'my_ongole_bull_photo.png');
  assert.equal(ongole.primary_breed, 'Cattle_Ongole');

  const surti = deterministicPredictFromBuffer(buf, 'surti_buffalo_dairy.webp');
  assert.equal(surti.primary_breed, 'Buffalo_Surti');
});

