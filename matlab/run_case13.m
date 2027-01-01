function run_case13
% Run from the matlab folder. No additional toolbox needed for these curves.
v = (0:0.1:120)';
[s,e] = passenger80(v,400);
[s7,e7] = passenger80(v,700);
expected = [1180.0413157313 994.0413157313 1440.0413157313 1181.0413157313];
assert(max(abs([s(end) e(end) s7(end) e7(end)]-expected)) < 1e-6);
assert(s(1)==0 && e(1)==0 && all(diff(s)>0) && all(diff(e)>0));
assert(max(abs(s7-s-v/3.6*7.8)) < 1e-8);
figure('Name','Case 13 | Passenger P');
plot(s,v,'b-',e,v,'r-',s7,v,'b--',e7,v,'r--','LineWidth',1.6);
set(gca,'XDir','reverse'); grid on;
xlabel('Metres before stop'); ylabel('Approach speed (km/h)');
legend('Service 400 m','Emergency 400 m','Service 700 m','Emergency 700 m','Location','best');
disp('Case 13 MATLAB checks passed.');
end
