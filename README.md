# Quantum Well Explorer · 1D, 2D and 3D Schrödinger Solvers

Quantum Well Explorer computes energy levels and visualizes wavefunctions for the time-independent Schrödinger equation. It includes MATLAB solvers and an interactive browser simulator for one-, two-, and three-dimensional wells.

[Open the interactive simulator](https://darkj0y.github.io/quantum-well-explorer/)

Choose a dimension tab, enter the applied bias in volts, and adjust the well width, barrier and state indices. Switch between the potential and probability density plots. **Play superposition** shows the time-dependent probability density of an equal mixture of adjacent x states, with the phase slowed for viewing. The 3D tab includes a rotation slider. To serve the app locally, run `python -m http.server 8000 --directory docs` from the repository root and visit `http://localhost:8000`.

## Run in MATLAB

Open this folder in MATLAB and run a command from the Command Window.

| Command | What it opens |
| --- | --- |
| `Hamilton` | An interactive finite or infinite square well solver. Enter `Finite` or `Infinite`, the well width in nanometers, and the number of states to plot. For a finite well, enter the barrier height in electronvolts when prompted. |
| `schrodinger` | An interactive shooting solver. Choose a potential profile and boundary configuration using the numbered prompts. The script scans trial energies and plots the resulting energies and probability densities. |
| `quantumWellND(2, 0.75, 4, 1.5, [1 1])` | 2D finite well with a 0.75 V bias, 4 nm width and 1.5 eV barrier per axis. |
| `quantumWellND(3, 0.75, 4, Inf, [1 1 1])` | 3D hard-wall well with a 0.75 V bias and 4 nm width. |

Call `quantumWellND` without assigning its return value to plot the potential and density. Assign the result to get coordinates, energy, wavefunction, density and potential arrays. The browser app and this MATLAB solver use the same separable finite-difference model, with the bias acting along x and one state index per dimension.

The shooting solver offers square, linear, quadratic, harmonic, and truncated potential profiles, plus an infinite well with an applied field. You can edit the spatial grid and energy scan settings near the top of `schrodinger.m`.

## Project files

| Files | Role |
| --- | --- |
| `Hamilton.m`, `schrodinger.m` | Command-line entry points |
| `quantumWellND.m` | MATLAB solver and plots for 2D and 3D wells |
| `docs/` | Browser simulator and GitHub Pages source |
| `potentialFun.m`, `waveFun.m`, `zero_cross_count.m` | Potential construction, wavefunction propagation, and zero-crossing detection |
| `energy_plotter.m`, `plotter.m` | Energy and probability density plots |
| `HamiltonApp.mlapp`, `app1.mlapp` | MATLAB App Designer files |
| `untitled.m`, `untitled.fig`, `data_func.m` | Legacy GUIDE interface and callback code |
| `image.png` | Original project image |

Open either `.mlapp` file in MATLAB App Designer to inspect its interface and callbacks. The original files share the repository root so MATLAB can resolve the existing helper files and GUI assets.
