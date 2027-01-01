
// Library imports
import libJsonBuilder.StructuredBuilder;

// Project imports
import libs.Database.Database;
import libs.Database.Tables.Modules;
import Queries;


public namespace Modules
{

    // libJsonBuilder does not escape strings, a single quote character in the database would result in invalid JSON
    public string JsonEscape( string text ) const
    {
        text = replaceEvery( text, "\\", "\\\\" );

        return replaceEvery( text, "\"", "\\\"" );
    }

    public void AddJson( TModulesRecord record, bool queryVersions ) throws
    {
        var name    = JsonEscape( record.Name );
        var version = JsonEscape( record.Version );

        Json.BeginObject();
            Json.AddElement( "architecture", JsonEscape( record.Architecture ) );
            Json.AddObject( "badges", "[]" );
            Json.AddElement( "categories", JsonEscape( record.Categories ) );
            Json.AddElement( "created_at", record.Added );
            Json.AddElement( "default_version", version );
            Json.AddElement( "description", JsonEscape( record.Description ) );
            Json.AddElement( "documentation", JsonEscape( record.Documentation ) );
            Json.AddElement( "downloads", record.Downloads );
            Json.AddObject( "exact_match", "false" );
            Json.AddElement( "homepage", "https://www.slang-lang.org/" );
            Json.AddElement( "id", name );
            Json.AddElement( "keywords", JsonEscape( record.Keywords ) );
            Json.AddElement( "max_stable_version", version );
            Json.AddElement( "max_version", version );
            Json.AddElement( "name", name );
            Json.AddElement( "newest_version", version );
            Json.AddElement( "recent_downloads", record.Downloads );
            Json.AddElement( "repository", JsonEscape( record.Repository ) );
            Json.AddElement( "updated_at", record.LastUpdate );

            if ( queryVersions ) {
                addVersions( record.Name, record.Architecture );
            }

            Json.AddObject( "yanked", "false" );
        Json.EndObject();
    }

    private void addVersions( string name, string architecture ) throws
    {
        var query = "SELECT version FROM modules
                        WHERE name = '" + mysql_real_escape_string( Database.Handle, name ) + "'
                          AND architecture = '" + mysql_real_escape_string( Database.Handle, architecture ) + "'
                        GROUP BY version
                        ORDER BY " + VersionOrder();

        var error = mysql_query( Database.Handle, query );
        if ( error ) {
            throw mysql_error( Database.Handle );
        }

        Json.BeginArray( "versions" );

        var result = mysql_store_result( Database.Handle );
        while ( mysql_fetch_row( result ) ) {
            Json.AddValue( JsonEscape( mysql_get_field_value( result, "version" ) ) );
        }

        Json.EndArray();
    }

    // String.ReplaceAll never terminates if the replacement contains the search string
    private string replaceEvery( string text, string search, string replacement ) const
    {
        var position = strfind( text, search, 0 );

        while ( position >= 0 ) {
            text = substr( text, 0, position ) + replacement + substr( text, position + strlen( search ) );

            position = strfind( text, search, position + strlen( replacement ) );
        }

        return text;
    }

}
