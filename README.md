# Sienci ATC Plugin for ncSender

A pneumatic automatic tool changer plugin for ncSender, designed for the Sienci ATC system.

## Features

- **Guided Setup Wizard**: Step-by-step configuration process with visual guides
- **Pneumatic Control**: Simple air-powered tool clamping and release
- **Tool Positions**: Configure up to 12 tool holder positions
- **Tool Length Probing**: Automatic tool length measurement
- **Fast Tool Changes**: Quick tool swaps without spindle rotation

## Requirements

- ncSender v0.3.111 or later
- Sienci ATC hardware
- Pneumatic air supply (90 PSI recommended)
- CNC controller with digital output for solenoid control

## Installation

1. Download the latest release from the [Releases](https://github.com/siganberg/ncsender-plugin-sienciatc/releases) page
2. In ncSender, go to Settings > Plugins
3. Click "Install from file" and select the downloaded zip file
4. Restart ncSender

## Configuration

1. Click on the Sienci ATC card in the Tool Changer panel
2. Follow the guided setup wizard:
   - Review hardware components
   - Configure pneumatic connections
   - Set up tool rack positions
   - Enter machine-specific parameters

## License

This project is licensed under the GPL-3.0 License - see the [LICENSE](LICENSE) file for details.

## Support

For issues and feature requests, please use the [GitHub Issues](https://github.com/siganberg/ncsender-plugin-sienciatc/issues) page.
