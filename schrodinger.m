
%% Schrodinger Wave Equation Solutions in 1D

clear all;
close all;

%% constants
h_bar = 1.055e-34;
m_e = 9.11e-31;
e = 1.602e-19;

%% inputs 
Lz = 8e-10;                     % width of the well (m)
N = 1000;                       % resolution of the z axis
E1 = 0;                         % lower bound of the energing shooting (eV)
E2 = 10;                        % upper bound of the energing shooting (eV)
steps = 100000;                 % steps resolution in energy shooting

%% get the energy steps
E = E1:1/steps:E2;              
dE = E(2) - E(1);

%% setting up x coordinates
z_min = -Lz;
z_max = Lz;
z = linspace(z_min,z_max,N);
dz = z(2)-z(1);

%% potential function

Vo = 10;                                        % highest potential
Vinf = 10e100;
Wz = Lz/2;                                      % well boundary

% define the function
disp('1. Infinite Well with field ');
disp('2. Harmonic Oscillator');
disp('3. Quadratic Potential Well');
disp('4. Linear Potential Well');
disp('5. Square Potential Well');
disp('6. Truncated Parabolic Well');
disp('7. Truncated |x| well');

 n = input('Enter a number: ');
 % untitled();
 %[n,sel] = data_func();
switch n
    case 1
        f = @(x) Vo/(Lz)*x;                           % Infnite Well with Field   
    case 2
        f = @(x) Vo/Lz^2*x.^2;                        % Harmonic Oscillator
    case 3
        f = @(x) Vo/(Wz-Lz)^2*(x + Lz).^2;            % Quadratic Potential Well
    case 4
        f = @(x) Vo/(Lz-Wz)*x + Vo + Vo/(Lz-Wz)*Wz;   % Linear Potential Well
    case 5
        f = @(x) Vo;                                  % Square Potential Well
    case 6
        f = @(x) Vo/Wz^2*x.^2;                        % Truncated Parabolic Well
    case 7
        f = @(x) abs(Vo/Wz*x);                        % Truncated |x| well
    otherwise
        disp('other value')
end


%%Type of potential
disp('Type of potential');
disp('1. V<-L && V>L');
disp('2. -L<V<L');

sel = input('Enter the type of the potential: ');


V = potentialFun(z,Wz,f,sel);                   % for potential wells : 1, for non potentials wells : 0
% V = zeros(1,length(z));

%%  Find the eigen-energies by Finite Difference Method

nozc = zeros(1,length(E));                      % non zero count
tv = zeros(1,length(E));                        % terminal values

for m = 1:length(E)                             % energy shooting
    psi = waveFun(E(m),V,dz,N);
    zc = zero_cross_count(psi);
    nozc(m) = zc;
    [zc,id] = zero_cross_count(psi);
    if range(id(1:end-1)) - range(id(2:end)) < 2
        nozc(m) = zc;
    else
        nozc(m) = -1;
    end
    tv(m) = psi(N);
end
E(nozc == -1) = [];
tv(nozc == -1) = [];
nozc(nozc == -1) = [];
tv = abs(tv);

% Determine the number of allowed eigen states in the provided energy range
es = unique(nozc);

% check for the higest eigen-state in the provided energy range 
ee = zeros(1,length(es));    
    
%% Find the eigen-energies for each eigenstate
for i = 1:length(es)
    [mtv,idx] = min(tv(nozc == es(i)));
    E_temp = E(nozc == es(i));
    ee(i) = E_temp(idx);
end

%% Display the results

disp(sprintf('Number of Eigen States between %d eV and %d eV : %d',E1,E2,length(es)));
disp('Allowed Energies (eV) : ');
disp(ee);

plotter(ee,z,V,dz,N);
energy_plotter(ee,z,V);