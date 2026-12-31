# Ash & Ember

A KDE Plasma 6 global theme and live ASCII wallpaper inspired by the bonfires
in Dark Souls. A bed of embers kindles into white-gold flames that climb and
wrap around a gently twisted iron sword. A four-winged ASCII dragonfly leaves
a trail of glowing embers. The embers curl into the hilt spark as it lands and
kindles the bonfire. It rests with its wings spread until the flames fade,
then lifts off as the loop resets.
Firelight catches the edges of the half-buried skulls.

The dragonfly's silhouette and movement draw on the
[Australian Museum's identification guide](https://australian.museum/learn/species-identification/ask-an-expert/what-do-dragonflies-and-damselflies-look-like/)
and [the Natural History Museum's flight overview](https://www.nhm.ac.uk/discover/dragonflies-the-ultimate-hunters.html).
The wallpaper caches the ASCII frames and draws the characters at screen
resolution on OpenGL and Vulkan. It runs at 20 fps on the desktop and about
13 fps for Banked embers. The theme pairs charcoal surfaces and amber accents
with Breeze controls and window decorations.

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

## Lock screen

Run `./install.sh --lock-screen` to select **Banked embers**, a quieter animated
scene with low copper flames set to the right on wide displays.

To adjust it later, open **System Settings → Security & Privacy → Screen Locking**
and choose **Configure Appearance…**. Select **Ash & Ember** under **Wallpaper
Type** to change the scene, size, or animation. To switch back, pick your
previous wallpaper type there.

## Requirements

KDE Plasma 6, its KPackage and theme CLI tools, Bash, and the Qt 6 `qdbus`
command (`qdbus6` on some distributions). Installation runs as your desktop user.

The animation images and shader package are included. To regenerate them after
editing the artwork, run `./tools/render-atlases.sh` with the Qt 6 `qml` runner,
Qt Shader Tools (`qsb`), and ImageMagick 7 installed.

The 160 × 90 character grid uses tonal samples from the
[skull studies](tools/skull-studies.png). Run `./tools/sample-skulls.sh` before
rebuilding the atlases if the studies change. The source was generated with
ImageGen using a prompt for two weathered, anatomically accurate skulls on
pure black, facing inward at different three-quarter angles. The left skull
has no lower jaw. The right has a chipped jaw. Directional warm light
defines the brow, cheekbones, and dark cavities at low resolution.
