set -e
/Applications/Blender.app/Contents/MacOS/Blender -b film/Standard.blend -t 8 --python-expr 'import bpy;p=bpy.context.preferences.addons["cycles"].preferences;p.compute_device_type="METAL";p.refresh_devices();exec("for d in p.devices: d.use=d.type==\"METAL\"");s=bpy.context.scene;s.cycles.denoising_use_gpu=True;s.cycles.samples=6;s.render.use_overwrite=False' -o /tmp/kcurve/ -s 1 -e 352 -a
