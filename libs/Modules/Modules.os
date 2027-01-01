
// Library imports
import libJsonBuilder.StructuredBuilder;
import System.Exception;

// Project imports
import libs.Database.Tables.Modules;


public namespace Modules
{

    public bool Create( TModulesRecord module ) modify throws
    {
        try {
            verifyModule( module );

            var newModule = new TModulesRecord( Database.Handle ) {
                newModule.Architecture = module.Architecture;
                newModule.Categories   = module.Categories;
                newModule.Description  = module.Description;
                newModule.Documentation = module.Documentation;
                newModule.Keywords     = module.Keywords;
                newModule.Name         = module.Name;
                newModule.Owner        = module.Owner;
                newModule.Repository   = module.Repository;
                newModule.Version      = module.Version;

                newModule.insert();
            }

            return true;
        }
        catch ( string e ) {
            Json.AddElement( "message", e );
        }
        catch ( IException e ) {
            Json.AddElement( "message", e.what() );
        }

        return false;
    }

    public bool Delete( TModulesRecord module ) modify throws
    {
        try {
            var query = "UPDATE modules
                            SET deleted = NOW()
                          WHERE module = '" + module.Name + "'";

            Database.Execute( query );

            return true;
        }
        catch ( string e ) {
            Json.AddElement( "message", e );
        }
        catch ( IException e ) {
            Json.AddElement( "message", e.what() );
        }

        return false;
    }

    public bool Update( TModulesRecord module ) modify throws
    {
        try {
            // architecture, name and version identify a published module and therefore cannot be changed
            var identity = "architecture = '" + module.Architecture + "'
                        AND name = '" + module.Name + "'
                        AND owner = '" + module.Owner + "'
                        AND version = '" + module.Version + "'";

            Database.Query( "SELECT COUNT(*) AS matches FROM modules WHERE " + identity );
            Database.FetchRow();
            if ( cast<int>( Database.GetFieldValue( "matches" ) ) == 0 ) {
                throw "module not found";
            }

            var query = "UPDATE modules
                            SET keywords = '" + module.Keywords + "',
                                repository = '" + module.Repository + "',
                                description = '" + module.Description + "',
                                documentation = '" + module.Documentation + "',
                                categories = '" + module.Categories + "'
                          WHERE " + identity;

            Database.Execute( query );

            return true;
        }
        catch ( string e ) {
            Json.AddElement( "message", e );
        }
        catch ( IException e ) {
            Json.AddElement( "message", e.what() );
        }

        return false;
    }

    private void verifyModule( TModulesRecord module ) throws
    {
        // "_" separates name and version in the filename of uploaded modules
        Database.Query( "SELECT '" + module.Name + "' REGEXP '^[A-Za-z0-9.-]+$' AS valid_name,
                                '" + module.Architecture + "' REGEXP '^[A-Za-z0-9._-]+$' AS valid_architecture,
                                '" + module.Version + "' REGEXP '^(0|[1-9][0-9]*)[.](0|[1-9][0-9]*)[.](0|[1-9][0-9]*)(-[0-9A-Za-z-]+([.][0-9A-Za-z-]+)*)?(+[0-9A-Za-z-]+([.][0-9A-Za-z-]+)*)?$' AS valid_version" );
        Database.FetchRow();

        if ( Database.GetFieldValue( "valid_name" ) != "1" ) {
            throw "invalid module name, only letters, digits, '.' and '-' are allowed";
        }
        if ( Database.GetFieldValue( "valid_architecture" ) != "1" ) {
            throw "invalid architecture";
        }
        if ( Database.GetFieldValue( "valid_version" ) != "1" ) {
            throw "invalid version, expected major.minor.patch";
        }
        if ( module.Version == "0.0.0" ) {
            throw "version 0.0.0 is reserved for legacy placeholders";
        }

        // owning any version of a module allows uploading it, so nobody else may add versions to an existing module
        Database.Query( "SELECT COUNT(*) AS matches FROM modules WHERE name = '" + module.Name + "' AND NOT ( owner <=> '" + module.Owner + "' )" );
        Database.FetchRow();

        if ( cast<int>( Database.GetFieldValue( "matches" ) ) > 0 ) {
            throw "module name is already in use";
        }
    }

}
