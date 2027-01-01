
// library imports
import libCurl;
import libJsonBuilder.StructuredBuilder;

// project imports
import libs.Config.Consts;
import libs.Modules.Serializer;
import libs.Database.Tables.UserData;
import libs.Database.Tables.UserDataGithub;
import libs.Database.Tables.Users;


public namespace Accounts {

    public bool ChangeLanguage( string identifier, string language ) throws {
        Database.Execute(
            "UPDATE user_data SET language = '" + language + "' WHERE identifier = '" + identifier + "'"
        );

        return true;
    }

    public bool Delete( string identifier ) throws {
        Database.begin();

        // set user to deleted to that he cannot log in anymore
        Database.Execute(
            "UPDATE users SET deactivated = Now(), deleted = TRUE, username = CONCAT( username, '~', NOW() ) WHERE identifier = '" + identifier + "'"
        );

        Database.commit();

        return true;
    }

    public bool GenerateApiKey( string identifier ) throws {
        // the identifier is known to the client, so the key must not be derived from it and the current time only
        Database.Execute( "UPDATE user_data
                              SET api_key = SHA2( CONCAT( UUID(), RAND(), NOW( 6 ), RAND(), '" + identifier + "' ), 256 )
                            WHERE identifier = '" + identifier + "'" );

        return true;
    }

    public string GetApiKey( string identifier ) throws {
        Database.Query( "SELECT api_key FROM user_data WHERE identifier = '" + identifier + "'" );
        Database.FetchRow();

        return Database.GetFieldValue( "api_key" );
    }

    // Logs in the owner of the given GitHub access token.
    // The user's identity is always retrieved from GitHub and never taken from the client, since anyone can look up
    // the (public) id and name of a GitHub user.
    public bool Login( string token ) throws {
        Database.Query( "SELECT '" + token + "' REGEXP '^[A-Za-z0-9_-]+$' AS valid_token" );
        Database.FetchRow();
        if ( Database.GetFieldValue( "valid_token" ) != "1" ) {
            throw "invalid token";
        }

        var request = new CurlRequest( GITHUB_USER_URL );
        request.setHeader( "Accept: application/json" );
        request.setHeader( "Authorization: Bearer " + token );
        request.setHeader( "User-Agent: modules.slang-lang.org" );

        var response = mysql_real_escape_string( Database.Handle, request.execute() );

        Database.Query( "SELECT JSON_VALID( '" + response + "' ) AS valid" );
        Database.FetchRow();
        if ( Database.GetFieldValue( "valid" ) != "1" ) {
            throw "could not reach GitHub";
        }

        Database.Query( "SELECT COALESCE( JSON_VALUE( '" + response + "', '$.id' ), '' ) AS id,
                                COALESCE( JSON_VALUE( '" + response + "', '$.login' ), '' ) AS login,
                                COALESCE( JSON_VALUE( '" + response + "', '$.email' ), '' ) AS email,
                                COALESCE( JSON_VALUE( '" + response + "', '$.avatar_url' ), '' ) AS avatar_url" );
        Database.FetchRow();

        var userId         = mysql_real_escape_string( Database.Handle, Database.GetFieldValue( "id" ) );
        var username       = mysql_real_escape_string( Database.Handle, Database.GetFieldValue( "login" ) );
        var email          = mysql_real_escape_string( Database.Handle, Database.GetFieldValue( "email" ) );
        var userProfileUrl = mysql_real_escape_string( Database.Handle, Database.GetFieldValue( "avatar_url" ) );

        if ( !userId || !username ) {
            throw "GitHub did not accept the token";
        }

        if ( !provideUser( userId ) ) {
            Register( userId, username, email, userProfileUrl );

            if ( !provideUser( userId ) ) {
                throw "failed to register user";
            }
        }

        return true;
    }

    public string Register( string userId, string username, string email, string userProfileUrl ) throws {
        // evaluate the hash only once, it is used in several tables
        Database.Query( "SELECT " + Database.prepareEncrypt( username, strftime( "%Y-%m-%dT%H:%M:%S" ) ) + " AS identifier" );
        Database.FetchRow();
        var identifier = Database.GetFieldValue( "identifier" );

        Database.begin();

        try {
            Database.Execute(
                "INSERT INTO users ( identifier, username ) VALUES ( '" + identifier + "', '" + username + "' )"
            );

            Database.Execute(
                "INSERT INTO user_data ( identifier, email, send_login_notifications, send_mail_notifications )
                                VALUES ( '" + identifier + "', '" + email + "', FALSE, TRUE )"
            );

            InsertUser( identifier, userId, username, email, userProfileUrl );

            GenerateApiKey( identifier );

            Database.commit();
        }
        catch ( string e ) {
            Database.rollback();

            throw e;
        }

        return identifier;
    }

    private bool provideUser( string userId ) throws {
        var query = "SELECT ud.api_key, ud.language, udg.identifier, udg.username
                       FROM users u
                       JOIN user_data_github udg ON ( u.identifier = udg.identifier )
                       JOIN user_data ud ON ( u.identifier = ud.identifier )
                      WHERE udg.external_id = '" + userId + "'";
        //print( query );

        var result = Database.Query( query );
        if ( !mysql_fetch_row( result ) ) {
            return false;
        }

        Json.AddElement( "result", "success" );
        Json.BeginObject( "data" );
        Json.AddElement( "apiKey", mysql_get_field_value( result, "api_key" ) );
        Json.AddElement( "identifier", mysql_get_field_value( result, "identifier" ) );
        Json.AddElement( "language", mysql_get_field_value( result, "language" ) );
        Json.AddElement( "username", Modules.JsonEscape( mysql_get_field_value( result, "username" ) ) );
        Json.EndObject();

        return true;
    }

    public bool UpdateUser( TUserDataRecord user ) modify throws {
        var query = "UPDATE user_data
                        SET language                 = '" + user.Language + "',
                            send_login_notifications = " + user.SendLoginNotifications + ",
                            send_mail_notifications  = " + user.SendMailNotifications + "
                      WHERE identifier               = '" + user.Identifier + "'";
        //print( query );

        try {
            return Database.Execute( query );
        }

        return false;
    }

    private void InsertUser( string identifier, string userId, string username, string email, string userProfileUrl ) throws {
        var query = "INSERT INTO user_data_github ( identifier, external_id, username, email, profile_picture )
                                           VALUES ( '" + identifier + "', '" + userId + "', '" + username + "', '" + email + "', '" + userProfileUrl + "' )";

        Database.Execute( query );
    }

}
