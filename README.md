# Breakfast Forecast

An installable web app that guesses your next breakfast, records what you ate in this repository, and re-tunes its model from that record.

## How it works

1. You tap the dish you ate. The app commits it to `data/breakfast.json`.
2. That commit starts the **Tune breakfast model** workflow, which runs `model/tune.py`.
3. The workflow saves the best settings and their scores to `data/model.json`, and the app uses them for the next forecast.

Without a connection, changes wait on the device and are sent when you are back online.

## Set up

1. **Publish the site.** Go to Settings, then Pages. Under "Build and deployment", choose "Deploy from a branch", then `main` and `/ (root)`.
2. **Create a token.** Make a [fine-grained token](https://github.com/settings/personal-access-tokens/new) limited to this repository, with **Contents: Read and write**.
3. **Connect.** Open the site, choose **Connect GitHub** and paste the token. Do this once on each device.

The token is kept in that browser's local storage and sent only to `api.github.com`. Never commit it. If a device is lost, revoke the token on GitHub.

This repository is public, so the breakfast record is public too.

## The model

    score = (count + weekday * same_weekday_count + eps) * (1 - eta * gamma ^ days_since_last)

This is the formula from `model/original_mds.py` with two additions, both off by default: a weekday effect, and `half_life`, which lets old breakfasts fade. `eta` can also go below zero, for people who like repeats.

Tuning tries several thousand combinations. Each day is predicted from earlier days only, and moving a setting off its default has to earn its place. Tuned settings are used only after 19 breakfasts, and only if they beat the original settings on days they had not seen.

"Surprise" in the app is the average negative log likelihood. A random guess over 6 dishes scores 1.79, and lower is better.

## Run it locally

    python -m http.server 8000
    python -m unittest discover tests    # needs Node, to compare model.js with mds.py
    python model/tune.py

Fonts are Sansita and Asap, both under the SIL Open Font License.
