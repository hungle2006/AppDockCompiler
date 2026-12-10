# ESP Light 1.2.1-dev.2
Public experimental development release (2026-12-05); not production firmware. ESP32 compile and hardware validation are unconfirmed. Base: 1a8b02c6d06551f4fe8b34efc912cc9aba8ec60c.

- New project ID esp-light-5v-sim-dev; existing project unchanged.
- SIM800, A760/A767, SIM7600 model identification; unknown models fail closed. UART default 115200, optional 9600. Voice availability/VoLTE not inferred from registration alone.
- Nonblocking command sequencing; optional rejected commands are logged. CREG parsing handles mode 2 and quoted location fields. Periodic PIN, registration and RSSI checks. Single dial per alarm episode retained. DEV.2 removes SIM READY and network registration as dial gates; after successful AT/model initialization, a valid configured number and a latched unacknowledged alarm permit one attempt before status polling. PIN/CREG/RSSI remain diagnostic, and an unsuccessful dial is not retried automatically. Default call duration is 30000 ms from ATD. Hangup acknowledged or flagged; no automatic redial.
- A76 gain 6/7 opt-in. ATE0 intentionally retained. COPS? and CGDCONT? read-only; CSCON is not VoLTE. SMS indications only, no remote actions, no deletion and no AT&W. Incoming calls not answered.
- Validation required: ESP32 compile, Serial tests for registration/error/timeouts, real modem at actual baud, voice call and hangup, sensor/D13/5V relay regression. Use isolated 5V bench only. Do not use mains or safety-critical applications. Do not deploy as safety-critical alarm without hardware verification.
