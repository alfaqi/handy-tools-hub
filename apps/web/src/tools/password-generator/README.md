# Password Generator

Originally from `password-generator`.

## Features

- Length from 4 to 255 (slider or number input)
- Uppercase, lowercase, digits and symbols
- Editable symbol list, and an option to exclude look-alike characters
- At least one character from every selected type
- Copy and regenerate buttons
- Strength meter with estimated entropy
- Settings are remembered in the browser

## Security

- Randomness comes from `crypto.getRandomValues`, with rejection sampling to avoid modulo bias.
- Passwords are generated in the browser. The app does not send or store them.
- A copied password stays on the clipboard until something replaces it.
- The copy button needs HTTPS or `localhost`.
