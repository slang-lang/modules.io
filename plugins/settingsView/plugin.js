
mPlugin = {

	// consts
	SETTINGS_VIEW: "settingsView",

	// instance members
	pluginName: "settingsView",

	OnLoad: function( event ) {
		mElApiKey  = $( "#api_key" );
		mElModules = $( "#modules > tbody" );
	},

	OnLoadReady: function() {
		document.title = "Settings - Slang Modules";

		var elAppVersion = $( "#app_version" );
		elAppVersion.innerHTML = Templates.clone( "app_version" )
									.bind( "APP_VERSION", APP_VERSION )
									.str();

		this.QueryData();
		this.QueryModules();

		LoadingFinished();
	},

	GenerateApiKey: function() {
		Account.GenerateApiKey( () => {
			notifySuccess( "REGENERATE_SUCCESS" );

			mPlugin.QueryData();
		}, ( message ) => {
			notifyErrorNT( message );
		} );
	},

	Logout: function() {
		Account.Logout( OnLogoutSuccess );
	},

	QueryData: function() {
		Parameters.clear();

		get( "admin/users/settings/", ( response ) => {

			if ( response.settings && IsPlugin( "settingsView" ) ) {
				Cache.settings = response.settings;

				mPlugin.RenderData( response.settings );
			}

		} );
	},

	QueryModules: function() {
		Parameters.clear();

		get( "admin/modules/query/", ( response ) => {

			if ( response.modules && IsPlugin( "settingsView" ) ) {
				mPlugin.RenderModules( response.modules );
			}

		} );
	},

	Publish: function() {
		var architecture = $( "input[name='architecture']" );
		var categories   = $( "input[name='categories']" );
		var description  = $( "input[name='description']" );
		var documentation = $( "input[name='documentation']" );
		var keywords     = $( "input[name='keywords']" );
		var name         = $( "input[name='name']" );
		var repository   = $( "input[name='repository']" );
		var version      = $( "input[name='version']" );

		if ( !name.value.trim() || !version.value.trim() ) {
			notifyErrorNT( "Module name and version are required." );
			return;
		}

		Parameters.clear();
		Parameters.add( "architecture", architecture.value );
		Parameters.add( "categories", categories.value );
		Parameters.add( "description", description.value );
		Parameters.add( "documentation", documentation.value );
		Parameters.add( "keywords", keywords.value );
		Parameters.add( "name", name.value );
		Parameters.add( "repository", repository.value );
		Parameters.add( "version", version.value );

		post( "admin/modules/create/", ( response ) => {

			notifySuccessNT( "New module published successfully." );

			name.value     = "";
			categories.value = "";
			description.value = "";
			documentation.value = "";
			keywords.value = "";
			repository.value = "";
			version.value  = "";

			mPlugin.QueryModules();

		}, ( event ) => {

			var response = {};
			ParseJSON( event.currentTarget.responseText, response );

			notifyErrorNT( "Failed to publish module: " + ( response.message && response.message.message || "unknown error" ) );

		} );
	},

	RenderData: function( settings ) {
		if ( !settings ) {
			return;
		}

		mElApiKey.value = settings.apiKey;
	},

	RenderModules: function( modules ) {
		var list = "";
		var moduleTpl = Templates.clone( "template-module" );

		for ( var idx = 0; idx < modules.length; ++idx ) {
			var module = modules[ idx ];

			list += moduleTpl.clone()
						.bind( "ADDED", module.created_at )
						.bind( "ARCHITECTURE", module.architecture )
						.bind( "CATEGORIES", module.categories )
						.bind( "DESCRIPTION", module.description )
						.bind( "DOCUMENTATION", module.documentation )
						.bind( "DOWNLOADS", module.downloads )
						.bind( "LAST_UPDATE", module.updated_at )
						.bind( "KEYWORDS", module.keywords )
						.bind( "NAME", module.name )
						.bind( "REPOSITORY", module.repository )
						.bind( "TYPE", module.type )
						.bind( "VERSION", module.max_version )
						.str();
		}

		mElModules.innerHTML = list;
	}

};

mCurrentPlugin = mPlugin;

