# FightSense
# R(2+1)D-18 Baseline: Violence Detection

## Overview
A binary video classifier (violent vs non-violent) built on **R(2+1)D-18**, pretrained on Kinetics-400 and fine-tuned on **Real Life Violence Situations (RLVS)**. It was tested in-domain on a held-out RLVS split and out-of-domain on **Bus Violence**. It is the baseline that the X3D-S model was compared against.

## Model: R(2+1)D-18
- **Architecture:** an 18-layer ResNet video network that factorises each 3D convolution into a **2D spatial convolution followed by a 1D temporal convolution** (the "(2+1)D" in the name). This adds a nonlinearity between space and time and makes optimisation easier than with full 3D convolutions.
- **Source:** `torchvision.models.video.r2plus1d_18`, weights `R2Plus1D_18_Weights.KINETICS400_V1`
- **Kinetics-400 reference (as published):** 67.46% top-1, 40.52 GFLOPs
- **Head:** the final `fc` layer replaced with `nn.Linear(512, 2)`
- **Frozen:** stem, `layer1`, `layer2`. Their BatchNorm statistics stay fixed (in eval mode) during training.
- **Fine-tuned:** `layer3`, `layer4`, `fc`
- **Parameters:** 29.4M trainable of 31.3M total
- **Input:** 16 frames × 112 × 112, layout `(B, C, T, H, W)`
- **Normalisation:** mean `[0.43216, 0.394666, 0.37645]`, std `[0.22803, 0.22145, 0.216989]`

## Data
### Real Life Violence Situations (training / in-domain)
- 2,000 clips (1,000 Violence + 1,000 NonViolence), scraped from YouTube
- File types: 1,951 `.mp4`, 49 `.avi`
- Folder layout: `Train/Violence`, `Train/NonViolence`

### Bus Violence (out-of-domain test only)
- 1,400 clips (700 Violence + 700 NoViolence)
- Never used for training, threshold selection or any other tuning

## Data cleaning and preprocessing
1. **Exact-duplicate removal:** files grouped by size, then MD5-hashed inside same-size groups. **14 byte-identical duplicates removed → 1,986 clips.**
2. **Integrity check:** clips that can't be opened, have fewer than 8 frames, or are blank (mean pixel < 2) are rejected. **0 removed.** Final count: 994 NonViolence, 992 Violence.
3. **Frame caching:** 32 evenly spaced frames per clip, short side resized to 224 px (INTER_AREA), centre-cropped to 224 × 224, BGR → RGB, saved as uint8 `.npy`.
4. **Near-duplicate detection (pHash):** a 64-bit perceptual hash on 3 frames per clip (25%, 50%, 75%). Two clips count as near-duplicates if at least 2 of 3 hashes are within Hamming distance 6. Near-black frames are ignored. Clusters are formed with connected components.
   - **60 near-duplicate clusters covering 172 clips**, largest cluster 11, 0 clusters with mixed labels
5. **Grouped stratified split:** `StratifiedGroupKFold` (10 folds, seed 42). Fold 0 → test, fold 1 → validation, folds 2–9 → train. Every pHash cluster stays inside one split. **Leakage audit passed.**

| Split | NonViolence | Violence | Total |
|---|---|---|---|
| Train | 797 | 793 | 1,590 |
| Validation | 100 | 100 | 200 |
| Test (in-domain) | 97 | 99 | 196 |
| **Total** | **994** | **992** | **1,986** |

## Training
- **Augmentation (train only):** a random temporal window covering 50–100% of the clip → 16 evenly spaced frames; horizontal flip (p = 0.5); one random-resized crop (80–100% area) shared by all frames
- **Validation / test:** all 32 cached frames → 16 evenly spaced frames, no crop
- **Resizing and normalisation:** done on the GPU (bilinear, antialiased) to 112 × 112
- **Optimiser:** AdamW, backbone LR `1e-4`, head LR `1e-3`, weight decay `0.05`
- **Schedule:** 10% linear warm-up, then cosine decay
- **Loss:** cross-entropy with label smoothing `0.1`
- **Batch:** 8 (gradient accumulation 1), 6 epochs
- **Precision:** FP16 mixed precision, gradient clipping at norm 1.0
- **Model selection:** best validation F1, ties broken by lower validation log-loss. **Best epoch: 1 (val F1 0.980).**
- **Hardware:** NVIDIA GeForce RTX 4050 Laptop GPU (6 GB VRAM), PyTorch 2.14.1 + CUDA 13.0
- VideoMAE-base was planned as the main model but skipped because the GPU has less than 10 GB of VRAM.

## Evaluation protocol
- **Threshold:** chosen on the validation set only (F1-optimal over 0.05–0.95; ties go to the value closest to 0.5) → **0.50**, then frozen for test, robustness and Bus Violence
- **Metrics:** accuracy, precision, recall, F1, ROC-AUC, confusion matrix
- **Uncertainty:** 95% bootstrap confidence intervals (1,000 resamples)

## Results
| Split | n | Accuracy (95% CI) | Precision | Recall | F1 (95% CI) | ROC-AUC (95% CI) |
|---|---|---|---|---|---|---|
| Validation | 200 | 0.980 [0.955, 0.995] | 1.000 | 0.960 | 0.980 [0.956, 0.995] | 0.991 [0.972, 1.000] |
| Test (in-domain) | 196 | 0.939 [0.903, 0.969] | 0.948 | 0.929 | 0.939 [0.900, 0.970] | 0.988 [0.973, 0.998] |
| Bus Violence (out-of-domain) | 1,400 | 0.505 [0.479, 0.531] | 0.889 | 0.011 | 0.023 [0.009, 0.040] | 0.702 [0.676, 0.728] |

## Robustness under image degradation
In-domain test clips, no retraining, same frozen threshold (0.50).

| Condition | Setting | Accuracy | F1 | Accuracy drop | F1 drop |
|---|---|---|---|---|---|
| Clean | none | 0.939 | 0.939 | 0.000 | 0.000 |
| Blur | Gaussian, σ = 3 | 0.908 | 0.910 | 0.031 | 0.029 |
| Dark | brightness × 0.35 | 0.883 | 0.870 | 0.056 | 0.069 |
| Low-res | 56 × 56 → upscaled back | 0.944 | 0.946 | −0.005 | −0.007 |
| JPEG | quality 15 | 0.903 | 0.897 | 0.036 | 0.041 |

## Comparison with X3D-S (same in-domain test clips, n = 196)
| Model | Accuracy | F1 | ROC-AUC |
|---|---|---|---|
| R(2+1)D-18 | 0.939 | 0.939 | 0.988 |
| X3D-S | 0.990 | 0.990 | 0.999 |

## Key observations
- Strong in-domain performance (0.939 accuracy, 0.988 ROC-AUC), even though the best checkpoint came from epoch 1
- Large domain gap: on Bus Violence, recall collapses to 0.011 at the frozen threshold, so the model almost never flags violence there. A ROC-AUC of 0.702 shows its scores still carry some signal, but the RLVS threshold doesn't transfer.
- Darkness is the hardest degradation (−5.6 pts accuracy); low resolution barely matters, probably because the model already works at 112 px

## Limitations
- About 200 clips per evaluation split, so the confidence intervals are wide
- YouTube footage is not true CCTV footage
- Bus Violence is the only out-of-domain check
A local web app for the X3D-S violence detector trained in `violence_detection_x3d_4gb.ipynb`.

## Run it (PowerShell)

```powershell
cd $HOME\OneDrive\Desktop\CV_data\fightsense_app
python server.py
```

Then open http://localhost:8000.

Use the Python environment you trained in (it needs torch, pytorchvideo and opencv).
The server loads the newest `x3d_s_*.pt` checkpoint and `thresholds.json` from
`CV_runs\violence_x3d_s` in your home folder. Set `FIGHTSENSE_WORK` if they live elsewhere.

UI preview without the model: `python server.py --mock` (fake scores, labelled MOCK on screen).

## Files

- `index.html`: the built app (one self-contained file, served by server.py)
- `server.py`: the model API, same preprocessing and scoring as the notebook
- `ui-src/`: the React + Tailwind + shadcn source, including the Watermelon `card-split-accordian` component.
  Edit there, then `npm install` and `npm run build`, which rewrites `index.html`.
