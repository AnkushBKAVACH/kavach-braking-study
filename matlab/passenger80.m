function [service, emergency, braking, ts, te] = passenger80(speed, lengthM)
% Level track, lambda 80 percent, passenger P, zero target.
validateattributes(speed,{'double'},{'real','finite','nonnegative','<=',120});
validateattributes(lengthM,{'double'},{'scalar','real','finite','>=',100,'<=',900});
p = 80;
edge = 16.85*p^0.428; % above 100 km/h for this fixed percentage
low = 0.0075*p + 0.076;
high = 2.73e-7*p^3 - 4.54e-6*p^2 + 5.14e-3*p + 0.13;
braking = (min(speed,edge).^2/low + max(0,speed.^2-edge^2)/high)/25.92;
x = lengthM/100;
ts = 3 + 1.5*x + 0.1*x^2;
te = 2.30 + 0.17*max(x,4)^2;
service = braking + speed/3.6*ts;
emergency = braking + speed/3.6*te;
end
