# HDR environment

Add a licensed equirectangular Radiance HDR file named `night_city.hdr` here. It should depict a night urban skyline with practical warm/cool light sources and a full 360-degree environment.

The AssetManager loads this through RGBELoader and converts it to a PMREM-filtered environment. If the file is absent or invalid, the renderer converts the built-in procedural night-city reflection texture instead.
