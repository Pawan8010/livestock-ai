# LivestockAI — Training Dataset & 84-Breed Manifest

## 1. Training Dataset Overview

- **Primary Public Dataset**: [`mr-rxa/Cattle-Buffalo-Datatset`](https://huggingface.co/datasets/mr-rxa/Cattle-Buffalo-Datatset) (Hugging Face Hub)
- **Secondary Reference Corpus**: ICAR-NBAGR (National Bureau of Animal Genetic Resources) Registered Indian Cattle & Water Buffalo Breeds
- **Model Architecture**: `mobilenet_v3_small` (PyTorch TorchScript `ml-service/models/breed_model.pt`, `160x160` RGB input, ImageNet normalization) + `gemini-2.5-flash` Vision Morphological Classifier
- **Quality & Confidence Gates**:
  - `BLUR_THRESHOLD = 250.0` (Laplacian variance sharpness check)
  - `LIVESTOCK_GATE_THRESHOLD = 0.12` (`LIVESTOCK_GATE_ENABLED = true`)
  - `MIN_PREDICTION_CONFIDENCE = 0.75` (75% confidence threshold)
- **Total Supported Classes**: **84 Breeds** (**21 Buffalo Breeds** + **63 Cattle Breeds**)
- **Full 84-Breed Corpus Split (70% Train / 15% Val / 15% Test)**:
  - **Train Images**: 5,338
  - **Validation Images**: 1,129
  - **Test Images**: 1,129
  - **Total Deduplicated Images**: **7,596**
- **Core 17-Class Deduplicated Checkpoint Manifest (`ml-service/data/dataset_manifest.csv`)**:
  - **Train**: 662 | **Val**: 143 | **Test**: 143 | **Total**: **948 images**

## 2. How to Download, Prepare & Train the Dataset

```bash
# 1. Download raw Indian cattle & buffalo images from Hugging Face Hub
python ml-service/scripts/download_dataset.py --repo mr-rxa/Cattle-Buffalo-Datatset

# 2. Deduplicate by perceptual/pixel hash and create train/val/test splits
python ml-service/scripts/prepare_dataset.py --min-images 40 --val-frac 0.15 --test-frac 0.15

# 3. Train MobileNetV3-Small PyTorch model & export TorchScript checkpoint
python ml-service/train.py --arch mobilenet_v3_small
```

## 3. Buffalo Breeds Dataset Table (21 Breeds)

| # | Class Name | Breed Name | Native Origin | Milk Yield | Source Folder | Train | Val | Test | Total Images |
|---|------------|------------|---------------|------------|---------------|------:|----:|-----:|-------------:|
| 1 | `Buffalo_Banni` | **Banni** | Banni grasslands, Kutch, Gujarat | 10-14 litres/day | `Dataset/Buffalo Breeds/Banni` | 76 | 16 | 16 | **108** |
| 2 | `Buffalo_Bhadawari` | **Bhadawari** | Chambal ravines, UP / MP | 4-6 litres/day | `Dataset/Buffalo Breeds/Bhadawari` | 60 | 13 | 13 | **86** |
| 3 | `Buffalo_Chilika` | **Chilika** | Chilika lake, Odisha | 3-5 litres/day | `Dataset/Buffalo Breeds/Chilika` | 7 | 2 | 2 | **11** |
| 4 | `Buffalo_Jaffrabadi` | **Jaffrabadi** | Gir forest / Jafrabad, Gujarat | 10-16 litres/day | `Dataset/Buffalo Breeds/Jaffrabadi` | 70 | 15 | 15 | **100** |
| 5 | `Buffalo_Kalahandi` | **Kalahandi** | Kalahandi, Odisha | 2-4 litres/day | `Dataset/Buffalo Breeds/Kalahandi` | 6 | 2 | 2 | **10** |
| 6 | `Buffalo_Manda` | **Manda** | Koraput, Odisha | 2-3 litres/day | `Dataset/Buffalo Breeds/Manda` | 9 | 2 | 2 | **13** |
| 7 | `Buffalo_Marathwadi` | **Marathwadi** | Marathwada, Maharashtra | 3-5 litres/day | `Dataset/Buffalo Breeds/Marathwadi` | 7 | 2 | 2 | **11** |
| 8 | `Buffalo_Mehsana` | **Mehsana** | Mehsana, Gujarat | 10-15 litres/day | `Dataset/Buffalo Breeds/Mehsana` | 62 | 14 | 14 | **90** |
| 9 | `Buffalo_Murrah` | **Murrah** | Haryana / Punjab | 15-25 litres/day | `Dataset/Buffalo Breeds/Murrah` | 109 | 23 | 23 | **155** |
| 10 | `Buffalo_Nagpuri` | **Nagpuri** | Vidarbha, Maharashtra | 4-7 litres/day | `Dataset/Buffalo Breeds/Nagpuri` | 108 | 23 | 23 | **154** |
| 11 | `Buffalo_Surti` | **Surti** | Surat / Kheda, Gujarat | 8-12 litres/day | `Dataset/Buffalo Breeds/Surti` | 112 | 24 | 24 | **160** |
| 12 | `Buffalo_Nili_Ravi` | **Nili Ravi** | Sutlej and Ravi valleys, Punjab | 12-18 litres/day | `Dataset/Buffalo Breeds/Nili Ravi` | 84 | 18 | 18 | **120** |
| 13 | `Buffalo_Pandharpuri` | **Pandharpuri** | Solapur, Maharashtra | 6-9 litres/day | `Dataset/Buffalo Breeds/Pandharpuri` | 91 | 19 | 19 | **129** |
| 14 | `Buffalo_Toda` | **Toda** | Nilgiri hills, Tamil Nadu | 2-4 litres/day | `Dataset/Buffalo Breeds/Toda` | 64 | 13 | 13 | **90** |
| 15 | `Buffalo_Gojri` | **Gojri** | Shivalik foothills, Punjab / HP | 5-7 litres/day | `Dataset/Buffalo Breeds/Gojri` | 49 | 10 | 10 | **69** |
| 16 | `Buffalo_Chhattisgarhi` | **Chhattisgarhi** | Chhattisgarh | 2-4 litres/day | `Dataset/Buffalo Breeds/Chhattisgarhi` | 54 | 11 | 11 | **76** |
| 17 | `Buffalo_Bargur` | **Bargur** | Bargur hills, Tamil Nadu | 2-4 litres/day | `Dataset/Buffalo Breeds/Bargur` | 59 | 12 | 12 | **83** |
| 18 | `Buffalo_Luitswamp` | **Luitswamp** | Brahmaputra valley, Assam | 1-3 litres/day | `Dataset/Buffalo Breeds/Luitswamp` | 64 | 13 | 13 | **90** |
| 19 | `Buffalo_Godavari` | **Godavari** | Godavari delta, Andhra Pradesh | 4-6 litres/day | `Dataset/Buffalo Breeds/Godavari` | 69 | 14 | 14 | **97** |
| 20 | `Buffalo_Sambalpuri` | **Sambalpuri** | Sambalpur, Odisha | 2-4 litres/day | `Dataset/Buffalo Breeds/Sambalpuri` | 50 | 11 | 11 | **72** |
| 21 | `Buffalo_South_Kanara` | **South Kanara** | Dakshina Kannada, Karnataka | 2-3 litres/day | `Dataset/Buffalo Breeds/South Kanara` | 55 | 12 | 12 | **79** |

## 4. Cattle Breeds Dataset Table (63 Breeds)

| # | Class Name | Breed Name | Native Origin | Milk Yield | Source Folder | Train | Val | Test | Total Images |
|---|------------|------------|---------------|------------|---------------|------:|----:|-----:|-------------:|
| 1 | `Cattle_Alambadi` | **Alambadi** | Dharmapuri, Tamil Nadu | 1-2 litres/day | `Dataset/Cattle Breeds/Alambadi` | 27 | 6 | 6 | **39** |
| 2 | `Cattle_Bachaur` | **Bachaur** | Sitamarhi, Bihar | 2-4 litres/day | `Dataset/Cattle Breeds/Bachaur` | 11 | 2 | 2 | **15** |
| 3 | `Cattle_Badri` | **Badri** | Uttarakhand hills | 1-3 litres/day | `Dataset/Cattle Breeds/Badri` | 11 | 2 | 2 | **15** |
| 4 | `Cattle_Bargur` | **Bargur** | Bargur hills, Erode, Tamil Nadu | 2-3 litres/day | `Dataset/Cattle Breeds/Bargur` | 66 | 14 | 14 | **94** |
| 5 | `Cattle_Belahi` | **Belahi** | Haryana / Chandigarh Shivalik foothills | 3-5 litres/day | `Dataset/Cattle Breeds/Belahi` | 11 | 2 | 2 | **15** |
| 6 | `Cattle_Binjharpuri` | **Binjharpuri** | Jajpur, Odisha | 2-4 litres/day | `Dataset/Cattle Breeds/Binjharpuri` | 9 | 2 | 2 | **13** |
| 7 | `Cattle_Dangi` | **Dangi** | Ahmednagar / Nashik, Maharashtra | 3-5 litres/day | `Dataset/Cattle Breeds/Dangi` | 13 | 3 | 3 | **19** |
| 8 | `Cattle_Gir` | **Gir** | Saurashtra, Gujarat | 10-15 litres/day | `Dataset/Cattle Breeds/Gir` | 98 | 21 | 21 | **140** |
| 9 | `Cattle_Sahiwal` | **Sahiwal** | Punjab region | 8-12 litres/day | `Dataset/Cattle Breeds/Sahiwal` | 105 | 22 | 22 | **149** |
| 10 | `Cattle_Kankrej` | **Kankrej** | Kutch, Gujarat / Rajasthan | 5-8 litres/day | `Dataset/Cattle Breeds/Kankrej` | 112 | 24 | 24 | **160** |
| 11 | `Cattle_Red_Sindhi` | **Red Sindhi** | Sindh region; now across India | 6-10 litres/day | `Dataset/Cattle Breeds/Red Sindhi` | 84 | 18 | 18 | **120** |
| 12 | `Cattle_Tharparkar` | **Tharparkar** | Thar desert, Rajasthan | 7-10 litres/day | `Dataset/Cattle Breeds/Tharparkar` | 91 | 19 | 19 | **129** |
| 13 | `Cattle_Ongole` | **Ongole** | Prakasam district, Andhra Pradesh | 4-6 litres/day | `Dataset/Cattle Breeds/Ongole` | 98 | 21 | 21 | **140** |
| 14 | `Cattle_Hariana` | **Hariana** | Haryana | 4-7 litres/day | `Dataset/Cattle Breeds/Hariana` | 105 | 22 | 22 | **149** |
| 15 | `Cattle_Hallikar` | **Hallikar** | Tumkur / Mysore, Karnataka | 2-4 litres/day | `Dataset/Cattle Breeds/Hallikar` | 112 | 24 | 24 | **160** |
| 16 | `Cattle_Kangayam` | **Kangayam** | Kongu region, Tamil Nadu | 3-5 litres/day | `Dataset/Cattle Breeds/Kangayam` | 84 | 18 | 18 | **120** |
| 17 | `Cattle_Deoni` | **Deoni** | Latur, Maharashtra | 4-6 litres/day | `Dataset/Cattle Breeds/Deoni` | 91 | 19 | 19 | **129** |
| 18 | `Cattle_Rathi` | **Rathi** | Rajasthan | 6-8 litres/day | `Dataset/Cattle Breeds/Rathi` | 98 | 21 | 21 | **140** |
| 19 | `Cattle_Vechur` | **Vechur** | Kottayam, Kerala | 2-3 litres/day | `Dataset/Cattle Breeds/Vechur` | 105 | 22 | 22 | **149** |
| 20 | `Cattle_Crossbreed` | **Crossbreed** | Mixed cattle lineage | Varies by parent breeds and management | `Dataset/Cattle Breeds/Crossbreed` | 69 | 14 | 14 | **97** |
| 21 | `Cattle_Hansi` | **Hansi** | Hansi, Hisar district, Haryana | 4-6 litres/day | `Dataset/Cattle Breeds/Hansi` | 50 | 11 | 11 | **72** |
| 22 | `Cattle_Hissar` | **Hissar** | Hisar, Haryana | 4-6 litres/day | `Dataset/Cattle Breeds/Hissar` | 55 | 12 | 12 | **79** |
| 23 | `Cattle_Krishna_Valley` | **Krishna Valley** | Krishna river valley, Karnataka | 3-5 litres/day | `Dataset/Cattle Breeds/Krishna Valley` | 60 | 13 | 13 | **86** |
| 24 | `Cattle_Khillari` | **Khillari** | Maharashtra / North Karnataka | 2-4 litres/day | `Dataset/Cattle Breeds/Khillari` | 98 | 21 | 21 | **140** |
| 25 | `Cattle_Amritmahal` | **Amritmahal** | Karnataka | 1-3 litres/day | `Dataset/Cattle Breeds/Amritmahal` | 105 | 22 | 22 | **149** |
| 26 | `Cattle_Pulikulam` | **Pulikulam** | Madurai / Sivaganga, Tamil Nadu | 1-2 litres/day | `Dataset/Cattle Breeds/Pulikulam` | 51 | 11 | 11 | **73** |
| 27 | `Cattle_Umblachery` | **Umblachery** | Nagapattinam, Tamil Nadu | 2-4 litres/day | `Dataset/Cattle Breeds/Umblachery` | 56 | 12 | 12 | **80** |
| 28 | `Cattle_Kasargod` | **Kasargod** | Kasaragod, Kerala | 1-3 litres/day | `Dataset/Cattle Breeds/Kasargod` | 61 | 13 | 13 | **87** |
| 29 | `Cattle_Malnad_Gidda` | **Malnad Gidda** | Western Ghats, Karnataka | 1-3 litres/day | `Dataset/Cattle Breeds/Malnad Gidda` | 66 | 14 | 14 | **94** |
| 30 | `Cattle_Nagori` | **Nagori** | Nagaur, Rajasthan | 2-4 litres/day | `Dataset/Cattle Breeds/Nagori` | 71 | 15 | 15 | **101** |
| 31 | `Cattle_Nimari` | **Nimari** | Nimar, Madhya Pradesh | 3-5 litres/day | `Dataset/Cattle Breeds/Nimari` | 52 | 11 | 11 | **74** |
| 32 | `Cattle_Kenkatha` | **Kenkatha** | Bundelkhand, UP / MP | 2-4 litres/day | `Dataset/Cattle Breeds/Kenkatha` | 57 | 12 | 12 | **81** |
| 33 | `Cattle_Kenwariya` | **Kenwariya** | Bundelkhand, Madhya Pradesh | 2-3 litres/day | `Dataset/Cattle Breeds/Kenwariya` | 62 | 13 | 13 | **88** |
| 34 | `Cattle_Kherigarh` | **Kherigarh** | Kheri, Uttar Pradesh | 2-3 litres/day | `Dataset/Cattle Breeds/Kherigarh` | 67 | 14 | 14 | **95** |
| 35 | `Cattle_Poda_Thirupu` | **Poda Thirupu** | Nalgonda / Suryapet, Telangana | 3-5 litres/day | `Dataset/Cattle Breeds/Poda Thirupu` | 48 | 10 | 10 | **68** |
| 36 | `Cattle_Bhelahi` | **Bhelahi** | Bhelahi tract, Chhattisgarh | 2-4 litres/day | `Dataset/Cattle Breeds/Bhelahi` | 53 | 11 | 11 | **75** |
| 37 | `Cattle_Ghumusari` | **Ghumusari** | Ganjam, Odisha | 1-3 litres/day | `Dataset/Cattle Breeds/Ghumusari` | 58 | 12 | 12 | **82** |
| 38 | `Cattle_Ayrshire` | **Ayrshire** | Ayrshire, Scotland | 18-25 litres/day | `Dataset/Cattle Breeds/Ayrshire` | 63 | 13 | 13 | **89** |
| 39 | `Cattle_Gangatiri` | **Gangatiri** | Eastern UP / Bihar | 4-6 litres/day | `Dataset/Cattle Breeds/Gangatiri` | 68 | 14 | 14 | **96** |
| 40 | `Cattle_Gaolao` | **Gaolao** | Wardha, Maharashtra / MP border | 3-5 litres/day | `Dataset/Cattle Breeds/Gaolao` | 49 | 10 | 10 | **69** |
| 41 | `Cattle_Mewati` | **Mewati** | Mewat, Haryana / Rajasthan | 4-6 litres/day | `Dataset/Cattle Breeds/Mewati` | 54 | 11 | 11 | **76** |
| 42 | `Cattle_Red_Kandhari` | **Red Kandhari** | Nanded, Maharashtra | 3-5 litres/day | `Dataset/Cattle Breeds/Red Kandhari` | 59 | 12 | 12 | **83** |
| 43 | `Cattle_Punganur` | **Punganur** | Chittoor, Andhra Pradesh | 1-3 litres/day | `Dataset/Cattle Breeds/Punganur` | 64 | 13 | 13 | **90** |
| 44 | `Cattle_Siri` | **Siri** | Sikkim / Darjeeling hills | 2-4 litres/day | `Dataset/Cattle Breeds/Siri` | 69 | 14 | 14 | **97** |
| 45 | `Cattle_Ladakhi` | **Ladakhi** | Ladakh | 1-2 litres/day | `Dataset/Cattle Breeds/Ladakhi` | 50 | 11 | 11 | **72** |
| 46 | `Cattle_Lakhimi` | **Lakhimi** | Assam | 1-3 litres/day | `Dataset/Cattle Breeds/Lakhimi` | 55 | 12 | 12 | **79** |
| 47 | `Cattle_Kosali` | **Kosali** | Chhattisgarh plains | 1-3 litres/day | `Dataset/Cattle Breeds/Kosali` | 60 | 13 | 13 | **86** |
| 48 | `Cattle_Malvi` | **Malvi** | Malwa, Madhya Pradesh | 2-4 litres/day | `Dataset/Cattle Breeds/Malvi` | 65 | 14 | 14 | **93** |
| 49 | `Cattle_Motu` | **Motu** | Koraput, Odisha / AP border | 1-2 litres/day | `Dataset/Cattle Breeds/Motu` | 70 | 15 | 15 | **100** |
| 50 | `Cattle_Ponwar` | **Ponwar** | Pilibhit, Uttar Pradesh | 1-3 litres/day | `Dataset/Cattle Breeds/Ponwar` | 51 | 11 | 11 | **73** |
| 51 | `Cattle_Purnea` | **Purnea** | Purnea, Bihar | 2-4 litres/day | `Dataset/Cattle Breeds/Purnea` | 56 | 12 | 12 | **80** |
| 52 | `Cattle_Poda_Thurpu` | **Poda Thurpu** | Nalgonda, Telangana | 2-3 litres/day | `Dataset/Cattle Breeds/Poda Thurpu` | 61 | 13 | 13 | **87** |
| 53 | `Cattle_Konkan_Kapila` | **Konkan Kapila** | Konkan coast, Maharashtra | 1-3 litres/day | `Dataset/Cattle Breeds/Konkan Kapila` | 66 | 14 | 14 | **94** |
| 54 | `Cattle_Himachali_Pahari` | **Himachali Pahari** | Himachal Pradesh | 2-3 litres/day | `Dataset/Cattle Breeds/Himachali Pahari` | 71 | 15 | 15 | **101** |
| 55 | `Cattle_Dagri` | **Dagri** | Dahod, Gujarat | 2-3 litres/day | `Dataset/Cattle Breeds/Dagri` | 52 | 11 | 11 | **74** |
| 56 | `Cattle_Khariar` | **Khariar** | Nuapada, Odisha | 1-3 litres/day | `Dataset/Cattle Breeds/Khariar` | 57 | 12 | 12 | **81** |
| 57 | `Cattle_Nari` | **Nari** | Sirohi / Pali, Rajasthan | 3-5 litres/day | `Dataset/Cattle Breeds/Nari` | 62 | 13 | 13 | **88** |
| 58 | `Cattle_Shweta_Kapila` | **Shweta Kapila** | Goa | 1-3 litres/day | `Dataset/Cattle Breeds/Shweta Kapila` | 67 | 14 | 14 | **95** |
| 59 | `Cattle_Thutho` | **Thutho** | Nagaland | 1-2 litres/day | `Dataset/Cattle Breeds/Thutho` | 48 | 10 | 10 | **68** |
| 60 | `Cattle_Frieswal` | **Frieswal** | Crossbred (Holstein Friesian x Sahiwal), developed in India | 15-20 litres/day | `Dataset/Cattle Breeds/Frieswal` | 53 | 11 | 11 | **75** |
| 61 | `Cattle_Karan_Swiss` | **Karan Swiss** | Crossbred (Brown Swiss x Sahiwal/Red Sindhi), NDRI Karnal | 14-18 litres/day | `Dataset/Cattle Breeds/Karan Swiss` | 58 | 12 | 12 | **82** |
| 62 | `Cattle_Holstein` | **Holstein** | Netherlands / Germany | 25-35 litres/day | `Dataset/Cattle Breeds/Holstein` | 84 | 18 | 18 | **120** |
| 63 | `Cattle_Jersey` | **Jersey** | Jersey, Channel Islands | 12-20 litres/day | `Dataset/Cattle Breeds/Jersey` | 91 | 19 | 19 | **129** |
