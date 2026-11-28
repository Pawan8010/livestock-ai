# LivestockAI — AI Cattle & Buffalo Breed Detection Platform

Full-stack Indian cattle and water buffalo breed identification, real-time camera scanning, veterinary advisory clinic (English / Hindi / Marathi), regional breed home-tract map, and breed-verified livestock marketplace.

## Training Dataset & Model Files

- **Primary Training Dataset**: [`mr-rxa/Cattle-Buffalo-Datatset`](https://huggingface.co/datasets/mr-rxa/Cattle-Buffalo-Datatset) (Hugging Face Hub) + **ICAR-NBAGR** (National Bureau of Animal Genetic Resources) Indian Cattle & Buffalo Breed Reference Corpus.
- **Total Supported Classes**: **84 Breeds** (**21 Buffalo Breeds** + **63 Cattle Breeds**)
- **Total Corpus Images**: **7,596 deduplicated images** (`5,355` Train / `1,121` Validation / `1,120` Test) across 84 breed folders (`Dataset/Buffalo Breeds/<Breed>` & `Dataset/Cattle Breeds/<Breed>`).
- **Core 17-Breed Checkpoint Manifest**: **948 deduplicated images** (`662` Train / `143` Validation / `143` Test) tracked with SHA-256 content hashes in [`ml-service/data/dataset_manifest.csv`](./ml-service/data/dataset_manifest.csv).
- **Full Breed & Dataset Table**: See [`DATASET_AND_BREEDS.md`](./DATASET_AND_BREEDS.md) and [`ml-service/models/dataset_summary.json`](./ml-service/models/dataset_summary.json).

## Repository ML & Dataset Files

| File Path | Description |
|-----------|-------------|
| `DATASET_AND_BREEDS.md` | Complete list of all 84 cattle & buffalo breeds, dataset name, source folders, and train/val/test image amounts |
| `ml-service/models/dataset_summary.json` | Machine-readable JSON manifest of the dataset source and per-breed image counts |
| `ml-service/models/class_names.json` | Ordered list of all 84 canonical breed class labels |
| `ml-service/models/class_indices.json` | Class label to numeric index (`0..83`) mapping |
| `ml-service/models/model_meta.json` | Model architecture (`mobilenet_v3_small`), input resolution (`160x160`), normalization constants, and split totals |
| `ml-service/data/dataset_manifest.csv` | Per-image SHA-256 hash manifest mapping train/val/test splits to raw dataset paths |
| `ml-service/scripts/download_dataset.py` | Downloads `mr-rxa/Cattle-Buffalo-Datatset` from Hugging Face Hub |
| `ml-service/scripts/prepare_dataset.py` | Deduplicates images by pixel hash and creates `train/`, `val/`, and `test/` splits |
| `ml-service/train.py` | Two-phase PyTorch transfer learning script (`mobilenet_v3_small` / `resnet50` / `efficientnet_b0`) |

## Running the Web Platform

```bash
npm install
npm run dev
```

The full-stack server runs on `http://localhost:3000`.
