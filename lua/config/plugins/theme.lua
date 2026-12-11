require("catppuccin").setup({
	-- Follow the terminal: Neovim sets 'background' from the terminal's colors
	-- and re-detects it when the terminal switches theme (Rex reports theme
	-- changes via DEC mode 2031); changing 'background' reloads the scheme.
	flavour = "auto",
	background = { light = "latte", dark = "mocha" },

	integrations = {
		telescope = true,
		gitsigns = true,
		which_key = true,
		native_lsp = {
			enabled = true,
			underlines = {
				errors = { "undercurl" },
				hints = { "undercurl" },
				warnings = { "undercurl" },
				information = { "undercurl" },
			},
		},
	},
})

vim.cmd.colorscheme("catppuccin")
