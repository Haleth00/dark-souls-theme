# Ash & Ember

A KDE Plasma 6 global theme and live ASCII wallpaper inspired by the bonfires
in Dark Souls. An iron sword stands over
glowing coals as flames curl up the blade and sparks drift into the darkness.
The wallpaper renders the scene in QML. The theme pairs charcoal surfaces and
amber accents with Breeze controls and window decorations.

![Ash & Ember wallpaper showing an ASCII bonfire and sword](theme/contents/previews/preview.png)

## Install

Open a terminal in your Plasma 6 session, clone this repository, and run

```sh
./install.sh
```

This installs the packages for your user, applies the theme, and selects the
wallpaper on your Plasma desktops. The installer prints the location of a
backup of your previous Plasma configuration.

Run `./install.sh --install-only` for manual activation. Select **Ash & Ember**
in **System Settings → Colors & Themes → Global Theme** and in the desktop's
**Desktop and Wallpaper → Wallpaper Type** menu.

The wallpaper settings let you pause the animation and change the size of the
bonfire per desktop. To switch back, select your previous global theme and
wallpaper type in the same menus.

## Requirements

KDE Plasma 6, its KPackage and theme CLI tools, Bash, and the Qt 6 `qdbus`
command (`qdbus6` on some distributions). Installation runs as your desktop user.
