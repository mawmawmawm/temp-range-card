"""Demo data with a past, for tests/ha only: not part of the card.

A new Home Assistant has no history. The public websocket command imports hourly statistics only and there is none for states,
so this uses two internals of Home Assistant: a timestamp for async_set and the recorder's import with the 5-minute table.
When one of them changes, check.js reports SETUP, not CARD.
"""

from datetime import timedelta
from math import cos, pi

from homeassistant.components.recorder import get_instance
from homeassistant.components.recorder.db_schema import Statistics, StatisticsShortTerm
from homeassistant.components.recorder.models import StatisticMeanType
from homeassistant.util import dt as dt_util

# reading now, swing over the day (None: a new sensor without a past), unit, device class. The average of a day is reading - swing / 2
SENSORS = {
    "living_room_temperature": (21.4, 1.2, "°C", "temperature"),
    "kitchen_temperature": (22.6, 1.8, "°C", "temperature"),
    "bedroom_temperature": (18.9, 0.8, "°C", "temperature"),
    "office_temperature": (20.3, 0.6, "°C", "temperature"),
    "cellar_temperature": (12.0, 2.0, "°C", "temperature"),
    "new_temperature": (13.0, None, "°C", "temperature"),
    "living_room_humidity": (45.0, 6.0, "%", "humidity"),
    "door_battery": (80.0, 3.0, "%", "battery"),
    "window_battery": (12.0, 4.0, "%", "battery"),
}

# (hours ago, state, hvac_action). The first one: older than the chart, but within the 25 hours the card asks for. A new
# recorder does not hand out what was before the window, and a line starts where the history does.
ACTIVITY = {
    "climate.living_room": [(24.5, "auto", "idle"), (18, "auto", "heating"), (16, "auto", "idle"), (5, "auto", "heating"), (3.5, "auto", "idle")],
    "climate.kitchen": [(24.5, "auto", "idle"), (20, "auto", "heating"), (18.5, "auto", "idle"), (8, "auto", "cooling"), (7, "auto", "idle")],
    "binary_sensor.bedroom_window": [(24.5, "off", None), (10, "on", None), (9.9, "off", None), (2, "on", None), (1, "off", None)],
}


async def async_setup(hass, config):
    """Write the past into the recorder, then set the current states."""
    now = dt_util.utcnow()
    recorder = get_instance(hass)

    def past(value, swing, step, count):
        last = now.replace(minute=now.minute // 5 * 5 if step < 60 else 0, second=0, microsecond=0) - timedelta(minutes=step)
        for i in range(count):
            mean = value + swing * (cos(2 * pi * i * step / 1440) - 1) / 2
            yield {"start": last - timedelta(minutes=i * step), "mean": mean, "min": mean - 0.1, "max": mean + 0.1}

    for name, (value, swing, unit, kind) in SENSORS.items():
        entity_id = f"sensor.{name}"
        meta = {
            "mean_type": StatisticMeanType.ARITHMETIC,
            "has_sum": False,
            "name": None,
            "source": "recorder",
            "statistic_id": entity_id,
            "unit_class": "temperature" if kind == "temperature" else "unitless",
            "unit_of_measurement": unit,
        }
        if swing is not None:
            recorder.async_import_statistics(meta, list(past(value, swing, 5, 300)), StatisticsShortTerm)
            recorder.async_import_statistics(meta, list(past(value, swing, 60, 31 * 24)), Statistics)
        attributes = {"friendly_name": name.replace("_", " ").capitalize(), "unit_of_measurement": unit, "device_class": kind, "state_class": "measurement"}
        hass.states.async_set(entity_id, str(value), attributes)

    for entity_id, log in ACTIVITY.items():
        for hours, state, action in log:
            attributes = {"hvac_modes": ["off", "auto"], "hvac_action": action} if action else {"device_class": "window"}
            hass.states.async_set(entity_id, state, attributes, timestamp=(now - timedelta(hours=hours)).timestamp())
    return True
