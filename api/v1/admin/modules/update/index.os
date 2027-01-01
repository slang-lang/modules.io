#!/usr/bin/env webscript

// library imports

// project imports
import libs.API.Profile;
import libs.API.Utils;
import libs.Database.Tables.Modules;
import libs.Modules.Modules;
import libs.MainExecuteDB;


public bool Execute( int, string )
{
    API.VerifyApiKey();

    var module = new TModulesRecord() {
        module.Architecture  = API.retrieve( "architecture" );
        module.Categories    = API.retrieve( "categories", "" );
        module.Description   = API.retrieve( "description", "" );
        module.Documentation = API.retrieve( "documentation", "" );
        module.Keywords      = API.retrieve( "keywords", "" );
        module.Name          = API.retrieve( "name" );
        module.Owner         = API.retrieve( "identifier" );
        module.Repository    = API.retrieve( "repository", "" );
        module.Version       = API.retrieve( "version", "" );
    }

    return Modules.Update( module );
}

