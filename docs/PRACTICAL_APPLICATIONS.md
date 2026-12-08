# Practical Applications and Documentation Notes

## Application 1 — Velocity from position

Given position `s(t) = t² + 3t` metres, velocity is `v(t) = ds/dt = 2t + 3`.
At `t = 2 s`, the exact velocity is `7 m/s`.

With `h = 0.1`:
- Forward difference = 7.1 m/s
- Backward difference = 6.9 m/s
- Central difference = 7.0 m/s

Interpretation: the object is moving at an instantaneous velocity of 7 m/s at
the selected moment. This example is also available as the project's
position-time CSV dataset.

## Application 2 — Temperature change rate

Given `T(t) = 20 + 5t - 0.2t²` °C, where t is minutes:
`T'(t) = 5 - 0.4t` °C/min.
At `t = 5 min`, the exact rate is `3 °C/min`.

With `h = 0.1`:
- Forward difference = 2.98 °C/min
- Backward difference = 3.02 °C/min
- Central difference = 3.00 °C/min

Interpretation: at five minutes, the temperature is increasing at 3 °C/min.

## Application 3 — Signal slope

Given `A(t) = sin(t)`, the derivative is `A'(t) = cos(t)`.
At `t = 1`, the exact slope is approximately `0.5403023058681398`.

With `h = 0.01`:
- Forward difference ≈ 0.536085981012
- Backward difference ≈ 0.544500620738
- Central difference ≈ 0.540293300875

Interpretation: the derivative indicates the instantaneous rate of amplitude
change. Noise in sampled signals can strongly affect numerical derivatives.

## How to present these examples

For each application, show:
1. The real-world quantity being measured.
2. The mathematical function or dataset.
3. The derivative formula and its units.
4. The evaluation point and h.
5. The numerical outputs from each method.
6. The analytical reference, when available.
7. A short interpretation and one limitation.

Do not describe a synthetic example as real measured experimental data.
