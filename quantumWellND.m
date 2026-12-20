function result = quantumWellND(dimensions, bias, width, barrier, modes)
%QUANTUMWELLND Solve a separable quantum well on a finite-difference grid.
% Units: bias in V, width in nm, barrier and returned energy in eV.
% Use Inf for hard walls. MODES contains one positive index per dimension.
arguments
    dimensions (1,1) double {mustBeMember(dimensions,[2 3])} = 2
    bias (1,1) double {mustBeFinite} = 0
    width (1,1) double {mustBePositive,mustBeFinite} = 4
    barrier (1,1) double {mustBePositive} = 1.5
    modes (1,:) double {mustBePositive,mustBeInteger} = ones(1,dimensions)
end

N = 60;
if numel(modes) ~= dimensions || any(modes > N)
    error('quantumWellND:InvalidModes', ...
        'Provide one mode index (1 through %d) per dimension.', N);
end

extent = width;
if isfinite(barrier)
    extent = 1.8 * width;
end
dx = extent / (N+1);
x = (-extent/2 + dx*(1:N)).';
coefficient = 0.03809982 / dx^2; % hbar^2/(2*m_e), in eV nm^2
kinetic = coefficient * (2*eye(N) - diag(ones(N-1,1),1) - diag(ones(N-1,1),-1));
base = zeros(N,1);
if isfinite(barrier)
    base(abs(x) > width/2) = barrier;
end

wave = ones(repmat(N,1,dimensions));
potential = zeros(size(wave));
energy = 0;
for axis = 1:dimensions
    profile = base;
    if axis == 1
        profile = profile + bias * max(-0.5,min(0.5,x/width));
    end
    [vectors, values] = eig(kinetic + diag(profile), 'vector');
    [values, order] = sort(values);
    shape = ones(1,dimensions);
    shape(axis) = N;
    wave = wave .* reshape(vectors(:,order(modes(axis))) / sqrt(dx), shape);
    potential = potential + reshape(profile,shape);
    energy = energy + values(modes(axis));
end
result = struct('x',x,'energy',energy,'potential',potential, ...
    'wavefunction',wave,'density',abs(wave).^2);

if nargout == 0
    figure('Name',sprintf('%dD quantum well',dimensions));
    tiledlayout(1,2);
    fields = {potential,result.density};
    labels = {'Potential (eV)',sprintf('Probability density (nm^{-%d})',dimensions)};
    for k = 1:2
        nexttile;
        if dimensions == 2
            imagesc(x,x,fields{k}.');
            axis xy image;
        else
            [X,Y,Z] = meshgrid(x,x,x);
            slice(X,Y,Z,permute(fields{k},[2 1 3]),0,0,0);
            shading interp;
            axis equal tight;
            view(3);
            zlabel('z (nm)');
        end
        xlabel('x (nm)');
        ylabel('y (nm)');
        colorbar;
        title(labels{k});
    end
    sgtitle(sprintf('E = %.4f eV | bias = %.2f V',energy,bias));
end
end
