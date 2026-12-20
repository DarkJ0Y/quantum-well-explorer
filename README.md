# Quantum Well Explorer · 1D Schrödinger Solvers in MATLAB

Quantum Well Explorer computes energy levels and visualizes wavefunctions for the one-dimensional time-independent Schrödinger equation. The project includes a Hamiltonian matrix solver for finite and infinite wells and an energy-shooting solver for several potential profiles.

## Run in MATLAB

Open this folder in MATLAB and run either command from the Command Window.

| Command | What it opens |
| --- | --- |
| `Hamilton` | An interactive finite or infinite square well solver. Enter `Finite` or `Infinite`, the well width in nanometers, and the number of states to plot. For a finite well, enter the barrier height in electronvolts when prompted. |
| `schrodinger` | An interactive shooting solver. Choose a potential profile and boundary configuration using the numbered prompts. The script scans trial energies and plots the resulting energies and probability densities. |

The shooting solver offers square, linear, quadratic, harmonic, and truncated potential profiles, plus an infinite well with an applied field. You can edit the spatial grid and energy scan settings near the top of `schrodinger.m`.

## Project files

| Files | Role |
| --- | --- |
| `Hamilton.m`, `schrodinger.m` | Command-line entry points |
| `potentialFun.m`, `waveFun.m`, `zero_cross_count.m` | Potential construction, wavefunction propagation, and zero-crossing detection |
| `energy_plotter.m`, `plotter.m` | Energy and probability density plots |
| `HamiltonApp.mlapp`, `app1.mlapp` | MATLAB App Designer files |
| `untitled.m`, `untitled.fig`, `data_func.m` | Legacy GUIDE interface and callback code |
| `image.png` | Original project image |

Open either `.mlapp` file in MATLAB App Designer to inspect its interface and callbacks. The original files share the repository root so MATLAB can resolve the existing helper files and GUI assets.
