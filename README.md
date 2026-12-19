# FightSense UI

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
